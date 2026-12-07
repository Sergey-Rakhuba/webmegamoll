import "server-only";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { cache } from "react";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users, type User } from "@/db/schema";

const COOKIE = "wm_session";
const key = new TextEncoder().encode(process.env.SESSION_SECRET ?? "dev-secret-dev-secret-dev-secret-123");
const MAX_AGE = 60 * 60 * 24 * 30;

export async function createSession(userId: string) {
  const token = await new SignJWT({ uid: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(key);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

/** Поточний користувач (або null). Кешується в межах одного запиту. */
export const getUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key);
    const uid = payload.uid as string;
    const [u] = await db.select().from(users).where(eq(users.id, uid)).limit(1);
    if (!u || u.blocked) return null;
    return u;
  } catch {
    return null;
  }
});

export function isStaff(u: User | null) {
  return !!u && (u.role === "admin" || u.role === "moderator");
}

/** Для сторінок кабінету: якщо не авторизований — на вхід. */
export async function requireUser(locale: string, next?: string) {
  const u = await getUser();
  if (!u) redirect(`/${locale}/login${next ? `?next=${encodeURIComponent(next)}` : ""}`);
  return u;
}

export async function requireStaff(locale: string) {
  const u = await requireUser(locale, `/${locale}/admin`);
  if (!isStaff(u)) notFound();
  return u;
}
