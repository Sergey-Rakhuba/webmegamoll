import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import type { Dict } from "@/lib/i18n";

/** Дата як параметр для сирого SQL (postgres-js не серіалізує Date усередині sql``). */
export const ts = (d: Date) => sql`${d.toISOString()}::timestamptz`;

export type Period = { from: Date; to: Date };

/** Період із searchParams: ?days=7|30|90 або ?from=YYYY-MM-DD&to=YYYY-MM-DD */
export function parsePeriod(sp: Record<string, string | string[] | undefined>): Period & { days: number | null } {
  const g = (k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : (sp[k] as string | undefined)) ?? "";
  const to = /^\d{4}-\d{2}-\d{2}$/.test(g("to")) ? new Date(`${g("to")}T23:59:59Z`) : new Date();
  if (/^\d{4}-\d{2}-\d{2}$/.test(g("from"))) {
    const from = new Date(`${g("from")}T00:00:00Z`);
    if (from < to && to.getTime() - from.getTime() < 400 * 86400_000) return { from, to, days: null };
  }
  const days = [7, 30, 90].includes(Number(g("days"))) ? Number(g("days")) : 30;
  return { from: new Date(to.getTime() - (days - 1) * 86400_000), to, days };
}

export function dayKeys({ from, to }: Period) {
  const out: string[] = [];
  const d = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()));
  while (d <= to) { out.push(d.toISOString().slice(0, 10)); d.setUTCDate(d.getUTCDate() + 1); }
  return out;
}

type Row = { day: string; listing_id: number | null; type: string; n: number };

/** Події по днях для набору оголошень. */
export async function eventsByDay(listingIds: number[], p: Period, types = ["view", "phone_view", "favorite"]) {
  if (!listingIds.length) return [] as Row[];
  return db.execute<Row>(sql`
    select to_char(created_at at time zone 'UTC', 'YYYY-MM-DD') as day, listing_id, type, count(*)::int as n
    from events
    where listing_id in ${listingIds} and type in ${types} and created_at between ${ts(p.from)} and ${ts(p.to)}
    group by 1, 2, 3 order by 1`);
}

/** Ряди для графіка «разом»: [{day, view, phone_view, favorite}] */
export function totalSeries(rows: Row[], p: Period) {
  return dayKeys(p).map((day) => {
    const r: Record<string, number | string> = { day: day.slice(5), view: 0, phone_view: 0, favorite: 0 };
    for (const x of rows) if (x.day === day) r[x.type] = (r[x.type] as number) + x.n;
    return r;
  });
}

/** Ряди для порівняння до 5 оголошень: [{day, L12: n, L15: n}] */
export function compareSeries(rows: Row[], p: Period, ids: number[], type: string) {
  return dayKeys(p).map((day) => {
    const r: Record<string, number | string> = { day: day.slice(5) };
    for (const id of ids) r[`L${id}`] = 0;
    for (const x of rows) if (x.day === day && x.type === type && x.listing_id != null && ids.includes(x.listing_id)) r[`L${x.listing_id}`] = (r[`L${x.listing_id}`] as number) + x.n;
    return r;
  });
}

export type ListingPerf = { id: number; title: string; views: number; phones: number; favs: number; conv: number; photos: number; descLen: number; price: number | null; median: number | null };

export async function listingPerformance(userId: string, p: Period): Promise<ListingPerf[]> {
  const rows = await db.execute<ListingPerf>(sql`
    with ev as (
      select listing_id,
        count(*) filter (where type = 'view')::int as views,
        count(*) filter (where type = 'phone_view')::int as phones,
        count(*) filter (where type = 'favorite')::int as favs
      from events where created_at between ${ts(p.from)} and ${ts(p.to)} and listing_id is not null group by 1
    ),
    med as (
      select category_id, currency, percentile_cont(0.5) within group (order by price)::int as median
      from listings where status = 'active' and price is not null group by 1, 2
    )
    select l.id, l.title, coalesce(ev.views, 0) as views, coalesce(ev.phones, 0) as phones, coalesce(ev.favs, 0) as favs,
      case when coalesce(ev.views, 0) > 0 then round(100.0 * ev.phones / ev.views, 1)::float else 0 end as conv,
      (select count(*)::int from listing_photos ph where ph.listing_id = l.id) as photos,
      length(l.description) as "descLen", l.price, med.median
    from listings l
    left join ev on ev.listing_id = l.id
    left join med on med.category_id = l.category_id and med.currency = l.currency
    where l.user_id = ${userId} and l.status = 'active'
    order by phones desc, views desc`);
  return [...rows];
}

/** Алгоритм правил → рекомендації (етап 2: заміна/доповнення ШІ-агентом). */
export function recommend(p: ListingPerf, avgConv: number, rec: Dict["cab"]["rec"]) {
  const out: string[] = [];
  const f = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w)\}/g, (_, k) => String(v[k]));
  if (p.photos === 0) out.push(rec.noPhotos);
  else if (p.photos < 5) out.push(f(rec.fewPhotos, { n: p.photos }));
  if (p.descLen < 120) out.push(rec.shortDesc);
  if (p.price && p.median && p.price > p.median * 1.15) out.push(f(rec.priceHigh, { p: Math.round((p.price / p.median - 1) * 100) }));
  if (p.views >= 30 && p.conv < avgConv * 0.6) out.push(f(rec.lowConv, { c: p.conv }));
  if (p.views < 15) out.push(rec.lowViews);
  if (!out.length && p.conv > avgConv) out.push(f(rec.good, { c: Math.round(p.conv - avgConv) }));
  return out;
}
