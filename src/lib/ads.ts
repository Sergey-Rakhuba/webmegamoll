import "server-only";
import { and, eq, gte, isNull, lte, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { adPlacements, adSlots } from "@/db/schema";

/** Вибирає активне розміщення для слота (зважений випадковий вибір) і рахує показ. */
export async function pickAd(slotKey: string) {
  const [slot] = await db.select().from(adSlots).where(eq(adSlots.key, slotKey)).limit(1);
  if (!slot) return null;
  const now = new Date();
  const rows = await db
    .select()
    .from(adPlacements)
    .where(
      and(
        eq(adPlacements.slotId, slot.id),
        eq(adPlacements.active, true),
        or(isNull(adPlacements.startsAt), lte(adPlacements.startsAt, now)),
        or(isNull(adPlacements.endsAt), gte(adPlacements.endsAt, now)),
      ),
    );
  if (!rows.length) return { slot, ad: null };
  const total = rows.reduce((s, r) => s + Math.max(1, r.weight), 0);
  let n = Math.random() * total;
  const ad = rows.find((r) => (n -= Math.max(1, r.weight)) < 0) ?? rows[0];
  await db.update(adPlacements).set({ impressions: sql`${adPlacements.impressions} + 1` }).where(eq(adPlacements.id, ad.id));
  return { slot, ad };
}
