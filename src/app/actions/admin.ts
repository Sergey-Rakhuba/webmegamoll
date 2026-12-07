"use server";
import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { adPlacements, adSlots, categories, listings, moderationLog, users, type CategoryField } from "@/db/schema";
import { getUser, isStaff } from "@/lib/session";
import { credit } from "@/lib/wallet";
import { LISTING_DAYS } from "@/lib/config";

async function staff(adminOnly = false) {
  const u = await getUser();
  if (!isStaff(u) || (adminOnly && u!.role !== "admin")) throw new Error("forbidden");
  return u!;
}
const done = (fd: FormData) => revalidatePath(`/${String(fd.get("locale") ?? "uk")}/admin`, "layout");

export async function moderate(fd: FormData) {
  const m = await staff();
  const id = Number(fd.get("id"));
  const action = String(fd.get("action"));
  const reason = String(fd.get("reason") ?? "").trim().slice(0, 500) || null;
  const now = new Date();
  if (action === "approve") {
    await db.update(listings).set({ status: "active", rejectReason: null, publishedAt: sql`coalesce(${listings.publishedAt}, now())`, bumpedAt: now,
      // після редагування активного оголошення термін не продовжується безкоштовно
      expiresAt: sql`case when ${listings.expiresAt} > now() then ${listings.expiresAt} else ${new Date(now.getTime() + LISTING_DAYS * 86400_000).toISOString()}::timestamptz end` })
      .where(and(eq(listings.id, id), eq(listings.status, "pending_moderation")));
  } else if (action === "reject") {
    await db.update(listings).set({ status: "rejected", rejectReason: reason ?? "—" }).where(eq(listings.id, id));
  }
  await db.insert(moderationLog).values({ listingId: id, moderatorId: m.id, action, reason });
  done(fd);
}

export async function adminListing(fd: FormData) {
  await staff();
  const id = Number(fd.get("id"));
  const op = String(fd.get("op"));
  if (op === "archive") await db.update(listings).set({ status: "archived" }).where(eq(listings.id, id));
  if (op === "delete") await db.delete(listings).where(eq(listings.id, id));
  if (op === "vip") await db.update(listings).set({ vipUntil: new Date(Date.now() + 7 * 86400_000) }).where(eq(listings.id, id));
  done(fd);
}

export async function adminUser(fd: FormData) {
  const admin = await staff(true);
  const id = String(fd.get("id"));
  const op = String(fd.get("op"));
  const [u] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  if (!u) return;
  if (op === "verify") await db.update(users).set({ verifiedSeller: !u.verifiedSeller }).where(eq(users.id, id));
  if (op === "block" && u.id !== admin.id) await db.update(users).set({ blocked: !u.blocked }).where(eq(users.id, id));
  if (op === "role" && u.id !== admin.id) {
    const role = String(fd.get("role"));
    if (role === "user" || role === "moderator" || role === "admin") await db.update(users).set({ role }).where(eq(users.id, id));
  }
  if (op === "balance") {
    const cents = Math.round(Number(fd.get("amount")) * 100);
    if (cents && Math.abs(cents) <= 1_000_000) await credit(id, cents, "adjustment", { meta: { by: admin.id, note: String(fd.get("note") ?? "") } });
  }
  done(fd);
}

export async function adminCategory(fd: FormData) {
  await staff(true);
  const id = Number(fd.get("id"));
  const price = Math.round(Number(fd.get("price")) * 100);
  let fields: CategoryField[] | undefined;
  const raw = String(fd.get("fields") ?? "").trim();
  if (raw) {
    try { const v = JSON.parse(raw); if (Array.isArray(v)) fields = v; } catch { /* невалідний JSON — поля не змінюємо */ }
  }
  await db.update(categories).set({
    placementPriceCents: Number.isFinite(price) && price >= 0 ? price : undefined,
    name: { ro: String(fd.get("ro")), ru: String(fd.get("ru")), uk: String(fd.get("uk")) },
    ...(fields ? { fields } : {}),
  }).where(eq(categories.id, id));
  done(fd);
}

export async function adminSlot(fd: FormData) {
  await staff(true);
  const n = (k: string) => Math.max(0, Math.round(Number(fd.get(k)) || 0));
  await db.update(adSlots).set({
    desktopW: n("desktopW"), desktopH: n("desktopH"), mobileW: n("mobileW") || null, mobileH: n("mobileH") || null,
    maxKb: n("maxKb"), pricePerDayCents: Math.round(Number(fd.get("price")) * 100),
  }).where(eq(adSlots.id, Number(fd.get("id"))));
  done(fd);
}

export async function adminPlacement(fd: FormData) {
  await staff(true);
  const op = String(fd.get("op"));
  const id = Number(fd.get("id"));
  if (op === "create") {
    const kind = fd.get("kind") === "google" ? "google" : "house";
    const starts = String(fd.get("startsAt") ?? ""), ends = String(fd.get("endsAt") ?? "");
    await db.insert(adPlacements).values({
      slotId: Number(fd.get("slotId")), kind, title: String(fd.get("title") ?? "").slice(0, 120) || kind,
      linkUrl: String(fd.get("linkUrl") ?? "") || null, googleCode: kind === "google" ? String(fd.get("googleCode") ?? "") : null,
      weight: Math.max(1, Number(fd.get("weight")) || 1),
      startsAt: starts ? new Date(starts) : null, endsAt: ends ? new Date(ends) : null, active: true,
    });
  }
  const [p] = id ? await db.select().from(adPlacements).where(eq(adPlacements.id, id)).limit(1) : [];
  if (p && op === "toggle") await db.update(adPlacements).set({ active: !p.active }).where(eq(adPlacements.id, id));
  if (p && op === "approve") {
    const now = new Date();
    await db.update(adPlacements).set({ active: true, startsAt: now, endsAt: new Date(now.getTime() + (p.paidDays ?? 1) * 86400_000) }).where(eq(adPlacements.id, id));
  }
  if (p && op === "reject" && p.userId) {
    const [slot] = await db.select().from(adSlots).where(eq(adSlots.id, p.slotId)).limit(1);
    await credit(p.userId, (slot?.pricePerDayCents ?? 0) * (p.paidDays ?? 0), "refund", { meta: { placement: id } });
    await db.delete(adPlacements).where(eq(adPlacements.id, id));
  }
  if (p && op === "delete") await db.delete(adPlacements).where(eq(adPlacements.id, id));
  done(fd);
}
