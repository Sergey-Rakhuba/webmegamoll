import Link from "next/link";
import { getDict } from "@/lib/i18n";
import { requireUser } from "@/lib/session";
import { compareSeries, eventsByDay, listingPerformance, parsePeriod, recommend, totalSeries } from "@/lib/analytics";
import { AreaTotal, LinesChart } from "@/components/Charts";
import { SERIES } from "@/lib/palette";
import PeriodPicker from "@/components/PeriodPicker";

export default async function Analytics({ params, searchParams }: PageProps<"/[locale]/account/analytics">) {
  const { locale } = await params;
  const sp = await searchParams;
  const u = await requireUser(locale);
  const t = getDict(locale);
  const p = parsePeriod(sp);
  const perf = await listingPerformance(u.id, p);
  const allIds = perf.map((x) => x.id);
  const rows = await eventsByDay(allIds, p);
  const pick = String(sp.ids ?? "").split(",").map(Number).filter((n) => allIds.includes(n)).slice(0, 5);
  const ids = pick.length ? pick : allIds.slice(0, Math.min(3, allIds.length));
  const metric = sp.metric === "phone_view" ? "phone_view" : "view";
  const avgConv = perf.length ? perf.reduce((s, x) => s + x.conv, 0) / perf.length : 0;
  const fromS = p.from.toISOString().slice(0, 10), toS = p.to.toISOString().slice(0, 10);
  const base = `/${locale}/account/analytics`;
  const keep: Record<string, string> = p.days ? { days: String(p.days) } : { from: fromS, to: toS };
  const toggle = (id: number) => {
    const next = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id].slice(-5);
    return `${base}?${new URLSearchParams({ ...keep, metric, ids: next.join(",") })}`;
  };
  const sum = (k: "views" | "phones" | "favs") => perf.reduce((s, x) => s + x[k], 0);

  return (
    <div className="space-y-8">
      <PeriodPicker base={base} days={p.days} from={fromS} to={toS} t={t.cab} extra={{ ids: ids.join(","), metric }} />

      <div className="grid gap-3 sm:grid-cols-4">
        {[[t.cab.views, sum("views")], [t.cab.phoneViews, sum("phones")], [t.cab.favorites, sum("favs")], [t.cab.conversion, `${sum("views") ? ((100 * sum("phones")) / sum("views")).toFixed(1) : 0}%`]].map(([k, v]) => (
          <div key={String(k)} className="card p-5"><p className="text-xs text-muted">{k}</p><p className="h-serif gold-text text-4xl">{v}</p></div>
        ))}
      </div>

      <section className="card p-6">
        <h2 className="h-serif text-2xl">{t.cab.total}</h2>
        <div className="mt-4"><AreaTotal data={totalSeries(rows, p)} series={[{ key: "view", name: t.cab.views }, { key: "phone_view", name: t.cab.phoneViews }, { key: "favorite", name: t.cab.favorites }]} /></div>
      </section>

      <section className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="h-serif text-2xl">{t.cab.pickUpTo5}</h2>
          <div className="flex rounded-full border border-line p-1 text-sm">
            {(["view", "phone_view"] as const).map((m) => (
              <Link key={m} href={`${base}?${new URLSearchParams({ ...keep, ids: ids.join(","), metric: m })}`} className={`rounded-full px-3 py-1 ${metric === m ? "bg-gold text-ink" : "text-muted"}`}>
                {m === "view" ? t.cab.views : t.cab.phoneViews}
              </Link>
            ))}
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {perf.map((x) => {
            const i = ids.indexOf(x.id);
            return (
              <Link key={x.id} href={toggle(x.id)} className={`max-w-64 truncate rounded-full border px-3 py-1 text-xs ${i >= 0 ? "border-transparent text-ink" : "border-line text-muted hover:border-gold"}`} style={i >= 0 ? { background: SERIES[i] } : undefined}>
                {x.title}
              </Link>
            );
          })}
        </div>
        <div className="mt-4">
          <LinesChart data={compareSeries(rows, p, ids, metric)} series={ids.map((id) => ({ key: `L${id}`, name: perf.find((x) => x.id === id)?.title.slice(0, 28) ?? `#${id}` }))} />
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Ranking title={t.cab.best} items={perf.slice(0, 3)} locale={locale} t={t.cab} tone="ok" />
        <Ranking title={t.cab.worst} items={[...perf].reverse().slice(0, 3)} locale={locale} t={t.cab} tone="bad" />
      </section>

      <section className="card p-6">
        <h2 className="h-serif text-2xl">{t.cab.recommendations}</h2>
        <p className="mt-1 text-xs text-muted">{t.cab.aiNote}</p>
        <ul className="mt-4 divide-y divide-line">
          {perf.map((x) => {
            const r = recommend(x, avgConv, t.cab.rec);
            return r.length ? (
              <li key={x.id} className="py-4">
                <Link href={`/${locale}/account/l/${x.id}`} className="text-gold-2 hover:underline">{x.title}</Link>
                <ul className="mt-2 space-y-1 text-sm text-ivory/80">{r.map((s) => <li key={s}>◆ {s}</li>)}</ul>
              </li>
            ) : null;
          })}
        </ul>
      </section>
    </div>
  );
}

function Ranking({ title, items, locale, t, tone }: { title: string; items: { id: number; title: string; views: number; phones: number; conv: number }[]; locale: string; t: { views: string; phoneViews: string; conversion: string }; tone: "ok" | "bad" }) {
  return (
    <div className="card p-6">
      <h3 className={`h-serif text-2xl ${tone === "ok" ? "text-ok" : "text-bad"}`}>{title}</h3>
      <table className="mt-3 w-full text-sm">
        <thead><tr className="text-left text-xs text-muted"><th className="py-2 font-normal">#</th><th className="font-normal">{t.views}</th><th className="font-normal">{t.phoneViews}</th><th className="font-normal">%</th></tr></thead>
        <tbody>
          {items.map((x) => (
            <tr key={x.id} className="border-t border-line">
              <td className="max-w-48 truncate py-2"><Link href={`/${locale}/account/l/${x.id}`} className="hover:text-gold">{x.title}</Link></td>
              <td>{x.views}</td><td>{x.phones}</td><td>{x.conv}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
