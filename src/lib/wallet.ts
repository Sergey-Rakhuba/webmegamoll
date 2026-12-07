import "server-only";
import { and, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import { transactions, users } from "@/db/schema";

type Kind = "placement" | "promotion" | "advertising" | "adjustment";

/** Атомарне списання з гаманця. false — якщо коштів не вистачає. */
export async function charge(userId: string, cents: number, kind: Kind, opts: { listingId?: number; meta?: Record<string, unknown> } = {}) {
  return db.transaction(async (tx) => {
    const r = await tx
      .update(users)
      .set({ balanceCents: sql`${users.balanceCents} - ${cents}` })
      .where(and(eq(users.id, userId), gte(users.balanceCents, cents)))
      .returning({ id: users.id });
    if (!r.length) return false;
    await tx.insert(transactions).values({ userId, amountCents: -cents, kind, status: "completed", provider: "wallet", listingId: opts.listingId, meta: opts.meta ?? {} });
    return true;
  });
}

/** Зарахування (поповнення після успішної оплати, повернення, коригування адміном). */
export async function credit(userId: string, cents: number, kind: "topup" | "refund" | "adjustment", opts: { provider?: string; providerRef?: string; meta?: Record<string, unknown> } = {}) {
  return db.transaction(async (tx) => {
    await tx.update(users).set({ balanceCents: sql`${users.balanceCents} + ${cents}` }).where(eq(users.id, userId));
    await tx.insert(transactions).values({ userId, amountCents: cents, kind, status: "completed", provider: opts.provider ?? "system", providerRef: opts.providerRef, meta: opts.meta ?? {} });
  });
}
