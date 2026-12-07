"use server";
import crypto from "node:crypto";
import { and, desc, eq, gt, gte, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { consents, events, smsCodes, users } from "@/db/schema";
import { createSession, destroySession } from "@/lib/session";
import { sendSms } from "@/lib/sms";
import { CONSENT_VERSIONS } from "@/lib/config";
import { getDict } from "@/lib/i18n";

export type AuthState = {
  step: "phone" | "code";
  phone?: string;
  isNew?: boolean;
  devCode?: string;
  error?: string;
};

const hash = (s: string) => crypto.createHash("sha256").update(s).digest("hex");

function normalizePhone(raw: string) {
  const digits = raw.replace(/[^\d+]/g, "");
  const p = digits.startsWith("+") ? digits : `+${digits}`;
  return /^\+\d{9,15}$/.test(p) ? p : null;
}

export async function requestCode(_: AuthState, fd: FormData): Promise<AuthState> {
  const locale = String(fd.get("locale") ?? "ro");
  const t = getDict(locale).auth;
  const phone = normalizePhone(String(fd.get("phone") ?? ""));
  if (!phone) return { step: "phone", error: t.invalidPhone };

  const hourAgo = new Date(Date.now() - 3600_000);
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(smsCodes).where(and(eq(smsCodes.phone, phone), gte(smsCodes.createdAt, hourAgo)));
  if (n >= 5) return { step: "phone", phone, error: t.tooMany };

  const code = String(crypto.randomInt(100000, 1000000));
  await db.insert(smsCodes).values({ phone, codeHash: hash(code), expiresAt: new Date(Date.now() + 10 * 60_000) });
  const sent = await sendSms(phone, `webmegamoll: ${code}`);
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.phone, phone)).limit(1);
  return { step: "code", phone, isNew: !existing, devCode: sent.devVisible ? code : undefined };
}

export async function verifyCode(prev: AuthState, fd: FormData): Promise<AuthState> {
  const locale = String(fd.get("locale") ?? "ro");
  const next = String(fd.get("next") ?? "");
  const t = getDict(locale).auth;
  const phone = normalizePhone(String(fd.get("phone") ?? ""));
  const code = String(fd.get("code") ?? "").trim();
  if (!phone) return { ...prev, error: t.invalidPhone };

  const [row] = await db
    .select()
    .from(smsCodes)
    .where(and(eq(smsCodes.phone, phone), gt(smsCodes.expiresAt, new Date())))
    .orderBy(desc(smsCodes.createdAt))
    .limit(1);
  if (!row) return { ...prev, error: t.wrongCode };
  if (row.attempts >= 5) return { ...prev, error: t.tooMany };
  if (row.codeHash !== hash(code)) {
    await db.update(smsCodes).set({ attempts: row.attempts + 1 }).where(eq(smsCodes.id, row.id));
    return { ...prev, error: t.wrongCode };
  }
  await db.delete(smsCodes).where(eq(smsCodes.phone, phone));

  let [user] = await db.select().from(users).where(eq(users.phone, phone)).limit(1);
  if (!user) {
    if (fd.get("consentTerms") !== "on" || fd.get("consentData") !== "on") return { ...prev, error: t.consentsRequired };
    const name = String(fd.get("name") ?? "").trim().slice(0, 80) || null;
    const h = await headers();
    const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || null;
    const ua = h.get("user-agent");
    [user] = await db.insert(users).values({ phone, name, locale }).returning();
    await db.insert(consents).values([
      { userId: user.id, kind: "terms", version: CONSENT_VERSIONS.terms, ip, userAgent: ua },
      { userId: user.id, kind: "personal_data", version: CONSENT_VERSIONS.personal_data, ip, userAgent: ua },
    ]);
    await db.insert(events).values({ type: "signup", userId: user.id });
  }
  if (user.blocked) return { ...prev, error: t.blocked };
  await createSession(user.id);
  redirect(next.startsWith(`/${locale}/`) ? next : `/${locale}/account`);
}

export async function logoutAction(fd: FormData) {
  await destroySession();
  redirect(`/${String(fd.get("locale") ?? "ro")}`);
}
