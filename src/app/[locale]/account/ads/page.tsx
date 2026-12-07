import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { adPlacements, adSlots } from "@/db/schema";
import { getDict } from "@/lib/i18n";
import { requireUser } from "@/lib/session";
import { formatEur, isFuture } from "@/lib/config";
import AdForm from "./AdForm";

export default async function AdsCabinet({ params, searchParams }: PageProps<"/[locale]/account/ads">) {
  const { locale } = await params;
  const sp = await searchParams;
  const u = await requireUser(locale);
  const t = getDict(locale);
  const [slots, mine] = await Promise.all([
    db.select().from(adSlots).orderBy(asc(adSlots.id)),
    db.select({ p: adPlacements, slot: adSlots.name }).from(adPlacements).innerJoin(adSlots, eq(adSlots.id, adPlacements.slotId)).where(eq(adPlacements.userId, u.id)).orderBy(desc(adPlacements.createdAt)),
  ]);
  return (
    <div className="space-y-8">
      <div>
        <h2 className="h-serif text-3xl">{t.cab.adsTitle}</h2>
        <p className="mt-2 max-w-3xl text-sm text-muted">{t.cab.adsLead}</p>
      </div>
      {sp.ok && <p className="rounded-xl border border-ok/40 bg-ok/10 p-4 text-sm text-ok">{t.cab.pendingReview} ✓</p>}
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead><tr className="text-left text-xs text-muted"><th className="px-6 py-3 font-normal">{t.cab.slot}</th><th className="font-normal">{t.cab.sizes}</th><th className="font-normal">max</th><th className="px-6 text-right font-normal">{t.cab.pricePerDay}</th></tr></thead>
          <tbody>
            {slots.map((s) => (
              <tr key={s.id} className="border-t border-line">
                <td className="px-6 py-3">{s.name}</td>
                <td className="font-mono text-xs">{s.desktopW}×{s.desktopH}{s.mobileW ? ` / ${s.mobileW}×${s.mobileH}` : ""}</td>
                <td className="text-xs text-muted">{s.maxKb} KB · WebP</td>
                <td className="px-6 text-right text-gold">{formatEur(s.pricePerDayCents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <AdForm locale={locale} slots={slots.map((s) => ({ id: s.id, name: s.name, price: s.pricePerDayCents, size: `${s.desktopW}×${s.desktopH}` }))} t={t.cab} walletMsg={t.wallet.insufficient} />
      {mine.length > 0 && (
        <section className="card overflow-x-auto">
          <h3 className="h-serif p-6 pb-2 text-2xl">{t.cab.myCampaigns}</h3>
          <table className="w-full min-w-[640px] text-sm">
            <thead><tr className="text-left text-xs text-muted"><th className="px-6 py-2 font-normal"></th><th className="font-normal">{t.cab.slot}</th><th className="font-normal">{t.cab.impressions}</th><th className="font-normal">{t.cab.clicks}</th><th className="font-normal">{t.cab.ctr}</th><th className="px-6 font-normal"></th></tr></thead>
            <tbody>
              {mine.map(({ p, slot }) => {
                const st = !p.active && !p.startsAt ? t.cab.pendingReview : p.endsAt && !isFuture(p.endsAt) ? t.cab.finished : t.cab.running;
                return (
                  <tr key={p.id} className="border-t border-line">
                    <td className="px-6 py-3"><div className="flex items-center gap-3">{p.imagePath && <img src={p.imagePath} alt="" className="h-10 w-16 rounded object-contain bg-ink-3" />}{p.title}</div></td>
                    <td>{slot}</td><td>{p.impressions}</td><td>{p.clicks}</td>
                    <td>{p.impressions ? ((100 * p.clicks) / p.impressions).toFixed(2) : 0}%</td>
                    <td className="px-6 text-xs text-muted">{st}{p.endsAt ? ` · ${t.cab.until} ${p.endsAt.toLocaleDateString("uk-UA")}` : ""}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
