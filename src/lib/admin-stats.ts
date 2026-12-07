import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { dayKeys, ts, type Period } from "./analytics";

export async function kpis(p: Period) {
  const [r] = await db.execute<Record<string, number>>(sql`
    select
      (select count(*)::int from listings where status = 'active') as active,
      (select count(*)::int from listings where status = 'pending_moderation') as pending,
      (select count(*)::int from users) as users,
      (select count(*)::int from users where created_at between ${ts(p.from)} and ${ts(p.to)}) as new_users,
      (select coalesce(-sum(amount_cents), 0)::int from transactions where amount_cents < 0 and kind in ('placement','promotion','advertising') and status = 'completed' and created_at between ${ts(p.from)} and ${ts(p.to)}) as revenue,
      (select coalesce(sum(amount_cents), 0)::int from transactions where kind = 'topup' and status = 'completed' and created_at between ${ts(p.from)} and ${ts(p.to)}) as topups,
      (select coalesce(sum(impressions), 0)::int from ad_placements) as ad_impr,
      (select coalesce(sum(clicks), 0)::int from ad_placements) as ad_clicks,
      (select count(*)::int from ad_placements where user_id is not null and active = false and starts_at is null) as ads_pending`);
  return r;
}

/** Дохід по днях у розрізі послуг (євро). */
export async function revenueByDay(p: Period) {
  const rows = await db.execute<{ day: string; kind: string; cents: number }>(sql`
    select to_char(created_at at time zone 'UTC', 'YYYY-MM-DD') as day, kind, (-sum(amount_cents))::int as cents
    from transactions where amount_cents < 0 and status = 'completed' and kind in ('placement','promotion','advertising')
      and created_at between ${ts(p.from)} and ${ts(p.to)}
    group by 1, 2`);
  return dayKeys(p).map((day) => {
    const r: Record<string, string | number> = { day: day.slice(5), placement: 0, promotion: 0, advertising: 0 };
    for (const x of rows) if (x.day === day) r[x.kind] = x.cents / 100;
    return r;
  });
}

export async function trafficByDay(p: Period) {
  const rows = await db.execute<{ day: string; type: string; n: number }>(sql`
    select to_char(created_at at time zone 'UTC', 'YYYY-MM-DD') as day, type, count(*)::int as n
    from events where type in ('view','phone_view','signup','search') and created_at between ${ts(p.from)} and ${ts(p.to)}
    group by 1, 2`);
  return dayKeys(p).map((day) => {
    const r: Record<string, string | number> = { day: day.slice(5), view: 0, phone_view: 0, signup: 0, search: 0 };
    for (const x of rows) if (x.day === day) r[x.type] = x.n;
    return r;
  });
}

export async function byCategory(p: Period) {
  return db.execute<{ id: number; name: Record<string, string>; listings: number; views: number; revenue: number }>(sql`
    with top as (select id, coalesce(parent_id, id) as root from categories)
    select c.id, c.name,
      (select count(*)::int from listings l join top on top.id = l.category_id where top.root = c.id and l.status = 'active') as listings,
      (select count(*)::int from events e join top on top.id = e.category_id where top.root = c.id and e.type = 'view' and e.created_at between ${ts(p.from)} and ${ts(p.to)}) as views,
      (select coalesce(-sum(t.amount_cents), 0)::int from transactions t join listings l on l.id = t.listing_id join top on top.id = l.category_id
        where top.root = c.id and t.amount_cents < 0 and t.created_at between ${ts(p.from)} and ${ts(p.to)}) as revenue
    from categories c where c.parent_id is null order by views desc`);
}

export async function topSearches(p: Period) {
  return db.execute<{ q: string; n: number }>(sql`
    select lower(meta->>'q') as q, count(*)::int as n from events
    where type = 'search' and created_at between ${ts(p.from)} and ${ts(p.to)} and meta->>'q' is not null
    group by 1 order by 2 desc limit 10`);
}
