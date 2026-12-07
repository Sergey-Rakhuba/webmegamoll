"use server";
import { and, eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { adPlacements, adSlots, categories, events, listingPhotos, listings, users } from "@/db/schema";
import { getUser } from "@/lib/session";
import { saveBanner, saveListingPhoto } from "@/lib/images";
import { charge, credit } from "@/lib/wallet";
import { createPayment } from "@/lib/payments";
import { COUNTRIES, LISTING_DAYS, MAX_PHOTOS, PROMOTIONS, type PromotionKey } from "@/lib/config";

async function me() {
  const u = await getUser();
  if (!u) throw new Error("unauthorized");
  return u;
}
const loc = (fd: FormData) => String(fd.get("locale") ?? "ro");

export type FormState = { error?: string; fieldErrors?: Record<string, string> };

const base = z.object({
  categoryId: z.coerce.number().int().positive(),
  title: z.string().trim().min(5).max(140),
  description: z.string().trim().min(20).max(8000),
  price: z.union([z.literal("").transform(() => null), z.coerce.number().int().min(0).max(1_000_000_000)]),
  currency: z.enum(["EUR", "MDL", "UAH"]),
  country: z.enum(COUNTRIES.map((c) => c.code) as [string, ...string[]]),
  city: z.string().trim().min(2).max(80),
  condition: z.enum(["", "new", "used"]),
  contactPhone: z.string().trim().regex(/^\+?[\d\s()-]{9,20}$/),
  social: z.string().max(2000),
});

export async function saveListing(_: FormState, fd: FormData): Promise<FormState> {
  const u = await me();
  const locale = loc(fd);
  const id = Number(fd.get("id")) || null;
  const parsed = base.safeParse(Object.fromEntries(fd));
  if (!parsed.success) {
    const fe: Record<string, string> = {};
    for (const i of parsed.error.issues) fe[String(i.path[0])] = i.message;
    return { fieldErrors: fe };
  }
  const d = parsed.data;
  const [cat] = await db.select().from(categories).where(eq(categories.id, d.categoryId)).limit(1);
  if (!cat) return { fieldErrors: { categoryId: "?" } };

  // Атрибути з полів категорії
  const attrs: Record<string, string | number | boolean> = {};
  const fe: Record<string, string> = {};
  for (const f of cat.fields) {
    const raw = fd.get(`a_${f.key}`);
    if (f.type === "bool") { if (raw === "on") attrs[f.key] = true; continue; }
    const v = String(raw ?? "").trim();
    if (!v) { if (f.required) fe[`a_${f.key}`] = "required"; continue; }
    if (f.type === "number") { const n = Number(v); if (Number.isNaN(n)) fe[`a_${f.key}`] = "number"; else attrs[f.key] = n; }
    else if (f.type === "select") { if (f.options?.some((o) => o.value === v)) attrs[f.key] = v; else fe[`a_${f.key}`] = "option"; }
    else attrs[f.key] = v.slice(0, 200);
  }
  if (Object.keys(fe).length) return { fieldErrors: fe };

  const socialLinks = d.social.split(/\s+/).map((s) => s.trim()).filter((s) => /^https:\/\/[^\s]+$/.test(s)).slice(0, 6);
  const values = {
    categoryId: d.categoryId, title: d.title, description: d.description, price: d.price, currency: d.currency,
    country: d.country, city: d.city, condition: d.condition || null, contactPhone: d.contactPhone.replace(/[^\d+]/g, ""),
    socialLinks, attrs, updatedAt: new Date(),
  };

  let listingId: number;
  if (id) {
    const [own] = await db.select().from(listings).where(and(eq(listings.id, id), eq(listings.userId, u.id))).limit(1);
    if (!own) return { error: "not found" };
    // Оплачене оголошення після редагування повторно йде на модерацію
    const status = ["active", "rejected", "pending_moderation"].includes(own.status) ? "pending_moderation" : own.status;
    await db.update(listings).set({ ...values, status, rejectReason: null }).where(eq(listings.id, id));
    listingId = id;
  } else {
    const [row] = await db.insert(listings).values({ ...values, userId: u.id, status: "pending_payment" }).returning({ id: listings.id });
    listingId = row.id;
  }

  // Видалення позначених фото
  const remove = fd.getAll("removePhoto").map(Number).filter(Boolean);
  if (remove.length) await db.delete(listingPhotos).where(and(eq(listingPhotos.listingId, listingId), inArray(listingPhotos.id, remove)));
  // Нові фото → WebP
  const existing = await db.select({ n: sql<number>`count(*)::int` }).from(listingPhotos).where(eq(listingPhotos.listingId, listingId));
  let n = existing[0].n;
  const files = fd.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
  for (const f of files) {
    if (n >= MAX_PHOTOS) break;
    try {
      const p = await saveListingPhoto(f);
      await db.insert(listingPhotos).values({ listingId, ...p, sort: n++ });
    } catch { /* пропускаємо пошкоджені файли */ }
  }
  revalidatePath(`/${locale}/account`);
  redirect(`/${locale}/account?saved=${listingId}`);
}

export async function payPlacement(fd: FormData) {
  const u = await me();
  const locale = loc(fd);
  const id = Number(fd.get("id"));
  const [l] = await db.select().from(listings).where(and(eq(listings.id, id), eq(listings.userId, u.id))).limit(1);
  if (!l || !["pending_payment", "expired", "archived"].includes(l.status)) redirect(`/${locale}/account`);
  // Знято з публікації, але оплачений термін ще не минув — повертаємо без оплати
  if (l.status === "archived" && l.expiresAt && l.expiresAt.getTime() > Date.now()) {
    await db.update(listings).set({ status: "active" }).where(eq(listings.id, id));
    revalidatePath(`/${locale}/account`);
    redirect(`/${locale}/account`);
  }
  const [cat] = await db.select().from(categories).where(eq(categories.id, l.categoryId)).limit(1);
  const ok = await charge(u.id, cat.placementPriceCents, "placement", { listingId: id });
  if (!ok) redirect(`/${locale}/account/wallet?need=${cat.placementPriceCents}`);
  await db.update(listings).set({ status: "pending_moderation", updatedAt: new Date() }).where(eq(listings.id, id));
  revalidatePath(`/${locale}/account`);
  redirect(`/${locale}/account?paid=1`);
}

export async function setArchived(fd: FormData) {
  const u = await me();
  const locale = loc(fd);
  const id = Number(fd.get("id"));
  await db.update(listings).set({ status: "archived", updatedAt: new Date() }).where(and(eq(listings.id, id), eq(listings.userId, u.id), eq(listings.status, "active")));
  revalidatePath(`/${locale}/account`);
}

export async function deleteListing(fd: FormData) {
  const u = await me();
  const locale = loc(fd);
  await db.delete(listings).where(and(eq(listings.id, Number(fd.get("id"))), eq(listings.userId, u.id)));
  revalidatePath(`/${locale}/account`);
}

export async function promote(fd: FormData) {
  const u = await me();
  const locale = loc(fd);
  const id = Number(fd.get("id"));
  const key = String(fd.get("kind")) as PromotionKey;
  const p = PROMOTIONS[key];
  if (!p) return;
  const [l] = await db.select().from(listings).where(and(eq(listings.id, id), eq(listings.userId, u.id))).limit(1);
  if (!l) return;
  const ok = await charge(u.id, p.priceCents, "promotion", { listingId: id, meta: { kind: key } });
  if (!ok) redirect(`/${locale}/account/wallet?need=${p.priceCents}`);
  const now = new Date();
  const ext = (cur: Date | null, days: number) => new Date(Math.max(cur?.getTime() ?? 0, now.getTime()) + days * 86400_000);
  const set: Partial<typeof listings.$inferInsert> = {};
  if (key === "bump" || key === "bundle") set.bumpedAt = now;
  if (key === "highlight" || key === "bundle") set.highlightUntil = ext(l.highlightUntil, 7);
  if (key === "vip" || key === "bundle") set.vipUntil = ext(l.vipUntil, 7);
  if (key === "chat") set.chatEnabled = true;
  await db.update(listings).set(set).where(eq(listings.id, id));
  await db.insert(events).values({ type: "promotion", listingId: id, userId: u.id, meta: { kind: key } });
  revalidatePath(`/${locale}/account/l/${id}`);
  redirect(`/${locale}/account/l/${id}?promoted=${key}`);
}

export async function topup(fd: FormData) {
  const u = await me();
  const locale = loc(fd);
  const cents = Math.round(Number(fd.get("amount")) * 100);
  if (!(cents >= 100 && cents <= 100_000)) redirect(`/${locale}/account/wallet`);
  const pay = await createPayment({ amountCents: cents, txId: `${u.id}-${Date.now()}` });
  if (pay.redirectUrl) redirect(pay.redirectUrl); // реальний провайдер: перенаправлення на сторінку оплати, зарахування — у webhook
  await credit(u.id, cents, "topup", { provider: pay.provider, providerRef: pay.ref });
  revalidatePath(`/${locale}`, "layout");
  redirect(`/${locale}/account/wallet?ok=1`);
}

export async function updateProfile(fd: FormData) {
  const u = await me();
  const locale = loc(fd);
  const name = String(fd.get("name") ?? "").trim().slice(0, 80) || null;
  const email = String(fd.get("email") ?? "").trim().slice(0, 120) || null;
  const accountType = fd.get("accountType") === "business" ? "business" : "private";
  const companyName = accountType === "business" ? String(fd.get("companyName") ?? "").trim().slice(0, 120) || null : null;
  await db.update(users).set({ name, email, accountType, companyName }).where(eq(users.id, u.id));
  revalidatePath(`/${locale}/account/profile`);
  redirect(`/${locale}/account/profile?ok=1`);
}

export async function submitAd(_: FormState, fd: FormData): Promise<FormState> {
  const u = await me();
  const locale = loc(fd);
  const [slot] = await db.select().from(adSlots).where(eq(adSlots.id, Number(fd.get("slotId")))).limit(1);
  if (!slot) return { error: "slot" };
  const days = Math.min(90, Math.max(1, Number(fd.get("days")) || 0));
  const title = String(fd.get("title") ?? "").trim().slice(0, 120);
  const link = String(fd.get("linkUrl") ?? "").trim();
  if (!title) return { fieldErrors: { title: "required" } };
  if (!/^https:\/\/[^\s]+$/.test(link)) return { fieldErrors: { linkUrl: "https://…" } };
  const file = fd.get("banner");
  if (!(file instanceof File) || !file.size) return { fieldErrors: { banner: "required" } };
  const mfile = fd.get("bannerMobile");
  let img, mimg;
  try {
    img = await saveBanner(file, slot.desktopW, slot.desktopH, slot.maxKb);
    if (mfile instanceof File && mfile.size && slot.mobileW && slot.mobileH) mimg = await saveBanner(mfile, slot.mobileW, slot.mobileH, slot.maxKb);
  } catch {
    return { fieldErrors: { banner: "image" } };
  }
  const cost = slot.pricePerDayCents * days;
  const ok = await charge(u.id, cost, "advertising", { meta: { slot: slot.key, days } });
  if (!ok) return { error: `wallet:${cost}` };
  await db.insert(adPlacements).values({
    slotId: slot.id, kind: "banner", userId: u.id, paidDays: days, title, linkUrl: link,
    imagePath: img.path, mobileImagePath: mimg?.path ?? null, active: false,
  });
  revalidatePath(`/${locale}/account/ads`);
  redirect(`/${locale}/account/ads?ok=1`);
}
