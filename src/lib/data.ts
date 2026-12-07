import "server-only";
import { and, asc, desc, eq, gte, inArray, lte, sql, ilike, or, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { categories, listings, listingPhotos, users, type Category, type Listing, type ListingPhoto } from "@/db/schema";

export type CategoryNode = Category & { children: Category[] };

export async function getCategoryTree(): Promise<CategoryNode[]> {
  const all = await db.select().from(categories).orderBy(asc(categories.sort));
  const tops = all.filter((c) => c.parentId == null);
  return tops.map((t) => ({ ...t, children: all.filter((c) => c.parentId === t.id) }));
}

export async function getCategoryBySlug(slug: string) {
  const [c] = await db.select().from(categories).where(eq(categories.slug, slug)).limit(1);
  return c ?? null;
}

export async function getAllCategories() {
  return db.select().from(categories).orderBy(asc(categories.sort));
}

export type ListingCardData = Listing & { photo: ListingPhoto | null; verified: boolean; categorySlug: string };

async function attach(rows: Listing[]): Promise<ListingCardData[]> {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const photos = await db.select().from(listingPhotos).where(inArray(listingPhotos.listingId, ids)).orderBy(asc(listingPhotos.sort));
  const sellerIds = [...new Set(rows.map((r) => r.userId))];
  const sellers = await db.select({ id: users.id, verified: users.verifiedSeller }).from(users).where(inArray(users.id, sellerIds));
  const cats = await db.select({ id: categories.id, slug: categories.slug }).from(categories);
  return rows.map((r) => ({
    ...r,
    photo: photos.find((p) => p.listingId === r.id) ?? null,
    verified: sellers.find((s) => s.id === r.userId)?.verified ?? false,
    categorySlug: cats.find((c) => c.id === r.categoryId)?.slug ?? "",
  }));
}

export type ListingQuery = {
  categoryIds?: number[];
  q?: string;
  country?: string;
  city?: string;
  priceFrom?: number;
  priceTo?: number;
  condition?: string;
  sellerType?: string;
  attrs?: Record<string, string>; // key -> value; для чисел key_from / key_to
  sort?: "new" | "cheap" | "expensive";
  vipOnly?: boolean;
  limit?: number;
  offset?: number;
};

export async function searchListings(qry: ListingQuery) {
  const where: SQL[] = [eq(listings.status, "active")];
  if (qry.categoryIds?.length) where.push(inArray(listings.categoryId, qry.categoryIds));
  if (qry.q) {
    const term = `%${qry.q.trim()}%`;
    where.push(or(ilike(listings.title, term), ilike(listings.description, term))!);
  }
  if (qry.country) where.push(eq(listings.country, qry.country));
  if (qry.city) where.push(ilike(listings.city, `%${qry.city}%`));
  if (qry.priceFrom != null) where.push(gte(listings.price, qry.priceFrom));
  if (qry.priceTo != null) where.push(lte(listings.price, qry.priceTo));
  if (qry.condition) where.push(eq(listings.condition, qry.condition));
  if (qry.vipOnly) where.push(sql`${listings.vipUntil} > now()`);
  if (qry.sellerType) where.push(sql`${listings.userId} in (select id from users where account_type = ${qry.sellerType})`);
  for (const [k, v] of Object.entries(qry.attrs ?? {})) {
    if (!v || !/^[a-z0-9_]+$/i.test(k)) continue;
    if (k.endsWith("_from")) where.push(sql`(${listings.attrs}->>${k.slice(0, -5)})::numeric >= ${Number(v)}`);
    else if (k.endsWith("_to")) where.push(sql`(${listings.attrs}->>${k.slice(0, -3)})::numeric <= ${Number(v)}`);
    else where.push(sql`${listings.attrs}->>${k} = ${v}`);
  }
  const order =
    qry.sort === "cheap" ? [asc(listings.price)] :
    qry.sort === "expensive" ? [desc(listings.price)] :
    [desc(sql`(${listings.vipUntil} > now())`), desc(listings.bumpedAt)];
  const cond = and(...where);
  const [rows, [{ count }]] = await Promise.all([
    db.select().from(listings).where(cond).orderBy(...order).limit(qry.limit ?? 24).offset(qry.offset ?? 0),
    db.select({ count: sql<number>`count(*)::int` }).from(listings).where(cond),
  ]);
  return { items: await attach(rows), total: count };
}

export async function getListingsByIds(ids: number[]) {
  if (!ids.length) return [];
  const rows = await db.select().from(listings).where(inArray(listings.id, ids));
  return attach(rows);
}

export async function getListingFull(id: number) {
  const [l] = await db.select().from(listings).where(eq(listings.id, id)).limit(1);
  if (!l) return null;
  const photos = await db.select().from(listingPhotos).where(eq(listingPhotos.listingId, id)).orderBy(asc(listingPhotos.sort));
  const [seller] = await db.select().from(users).where(eq(users.id, l.userId)).limit(1);
  const [cat] = await db.select().from(categories).where(eq(categories.id, l.categoryId)).limit(1);
  return { listing: l, photos, seller, category: cat };
}

export async function getUserListings(userId: string) {
  const rows = await db.select().from(listings).where(eq(listings.userId, userId)).orderBy(desc(listings.updatedAt));
  return attach(rows);
}

export async function siteStats() {
  const [r] = await db.execute<{ active: number; verified: number }>(sql`
    select (select count(*)::int from listings where status = 'active') as active,
           (select count(*)::int from users where verified_seller) as verified`);
  return r;
}

export function isVip(l: Pick<Listing, "vipUntil">) {
  return !!l.vipUntil && l.vipUntil.getTime() > Date.now();
}
export function isHighlighted(l: Pick<Listing, "highlightUntil">) {
  return !!l.highlightUntil && l.highlightUntil.getTime() > Date.now();
}
