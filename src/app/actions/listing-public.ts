"use server";
import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { events, favorites, listings, users } from "@/db/schema";
import { getUser } from "@/lib/session";

/** Показати телефон: рахуємо phone_view і повертаємо номер (не віддаємо його в HTML одразу — захист від парсерів). */
export async function revealPhone(listingId: number) {
  const [row] = await db
    .select({ phone: listings.contactPhone, userPhone: users.phone, categoryId: listings.categoryId, status: listings.status })
    .from(listings)
    .innerJoin(users, eq(users.id, listings.userId))
    .where(eq(listings.id, listingId))
    .limit(1);
  if (!row || row.status !== "active") return null;
  await db.update(listings).set({ phoneViews: sql`${listings.phoneViews} + 1` }).where(eq(listings.id, listingId));
  const u = await getUser();
  await db.insert(events).values({ type: "phone_view", listingId, categoryId: row.categoryId, userId: u?.id ?? null });
  return row.phone || row.userPhone;
}

export async function toggleFavorite(listingId: number, locale: string) {
  const u = await getUser();
  if (!u) return { needLogin: true as const };
  const cond = and(eq(favorites.userId, u.id), eq(favorites.listingId, listingId));
  const [ex] = await db.select().from(favorites).where(cond).limit(1);
  if (ex) await db.delete(favorites).where(cond);
  else {
    await db.insert(favorites).values({ userId: u.id, listingId });
    await db.insert(events).values({ type: "favorite", listingId, userId: u.id });
  }
  revalidatePath(`/${locale}/l/${listingId}`);
  return { fav: !ex };
}
