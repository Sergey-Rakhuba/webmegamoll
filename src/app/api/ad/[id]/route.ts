import { eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { adPlacements } from "@/db/schema";

export async function GET(req: Request, ctx: RouteContext<"/api/ad/[id]">) {
  const { id } = await ctx.params;
  const [ad] = await db
    .update(adPlacements)
    .set({ clicks: sql`${adPlacements.clicks} + 1` })
    .where(eq(adPlacements.id, Number(id)))
    .returning();
  const link = ad?.linkUrl ?? "/";
  const target = /^https?:\/\//.test(link) ? link : new URL(link.startsWith("/") && !link.startsWith("//") ? link : "/", req.url).toString();
  return NextResponse.redirect(target, 302);
}
