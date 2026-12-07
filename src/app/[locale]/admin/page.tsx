import { parsePeriod } from "@/lib/analytics";
import { byCategory, kpis, revenueByDay, topSearches, trafficByDay } from "@/lib/admin-stats";
import { AreaTotal, Bars } from "@/components/Charts";
import PeriodPicker from "@/components/PeriodPicker";
import { formatEur } from "@/lib/config";
import { getDict, tr } from "@/lib/i18n";

export default async function AdminDashboard({ params, searchParams }: PageProps<"/[locale]/admin">) {
  const { locale } = await params;
  const p = parsePeriod(await searchParams);
  const t = getDict(locale);
  const [k, rev, traffic, cats, searches] = await Promise.all([kpis(p), revenueByDay(p), trafficByDay(p), byCategory(p), topSearches(p)]);
  const cards: [string, string | number, string?][] = [
    ["Дохід за період", formatEur(k.revenue), "розміщення + просування + реклама"],
    ["Поповнення гаманців", formatEur(k.topups)],
    ["Активні оголошення", k.active],
    ["Чекають модерації", k.pending, k.ads_pending ? `+ ${k.ads_pending} банерів` : undefined],
    ["Користувачі", k.users, `+${k.new_users} за період`],
    ["Реклама: покази / кліки", `${k.ad_impr.toLocaleString("uk-UA")} / ${k.ad_clicks}`, `CTR ${k.ad_impr ? ((100 * k.ad_clicks) / k.ad_impr).toFixed(2) : 0}%`],
  ];
  return (
    <div className="space-y-8">
      <PeriodPicker base={`/${locale}/admin`} days={p.days} from={p.from.toISOString().slice(0, 10)} to={p.to.toISOString().slice(0, 10)} t={t.cab} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map(([label, v, hint]) => (
          <div key={label} className="card p-5">
            <p className="text-xs text-muted">{label}</p>
            <p className="h-serif gold-text text-4xl">{v}</p>
            {hint && <p className="text-xs text-muted">{hint}</p>}
          </div>
        ))}
      </div>
      <section className="card p-6">
        <h2 className="h-serif text-2xl">Дохід по днях, €</h2>
        <div className="mt-4"><Bars stacked data={rev} series={[{ key: "placement", name: "Розміщення" }, { key: "promotion", name: "Просування" }, { key: "advertising", name: "Реклама" }]} /></div>
      </section>
      <section className="card p-6">
        <h2 className="h-serif text-2xl">Трафік</h2>
        <div className="mt-4"><AreaTotal data={traffic} series={[{ key: "view", name: "Перегляди" }, { key: "phone_view", name: "Показ телефону" }, { key: "search", name: "Пошуки" }, { key: "signup", name: "Реєстрації" }]} /></div>
      </section>
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="card overflow-x-auto p-6">
          <h2 className="h-serif text-2xl">Категорії</h2>
          <table className="mt-3 w-full text-sm">
            <thead><tr className="text-left text-xs text-muted"><th className="py-2 font-normal">Категорія</th><th className="font-normal">Активні</th><th className="font-normal">Перегляди</th><th className="text-right font-normal">Дохід</th></tr></thead>
            <tbody>{[...cats].map((c) => (
              <tr key={c.id} className="border-t border-line"><td className="py-2">{tr(c.name as never, locale)}</td><td>{c.listings}</td><td>{c.views}</td><td className="text-right text-gold">{formatEur(c.revenue)}</td></tr>
            ))}</tbody>
          </table>
        </section>
        <section className="card p-6">
          <h2 className="h-serif text-2xl">Що шукають</h2>
          <ol className="mt-3 space-y-2 text-sm">{[...searches].map((s, i) => (
            <li key={s.q} className="flex justify-between border-b border-line/60 pb-2"><span><span className="text-muted">{i + 1}.</span> {s.q}</span><b className="text-gold">{s.n}</b></li>
          ))}</ol>
        </section>
      </div>
    </div>
  );
}
