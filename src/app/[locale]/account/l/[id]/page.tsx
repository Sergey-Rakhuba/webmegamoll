import Link from "next/link";
import { notFound } from "next/navigation";
import { getDict } from "@/lib/i18n";
import { requireUser } from "@/lib/session";
import { getListingFull, isHighlighted, isVip } from "@/lib/data";
import { eventsByDay, parsePeriod, totalSeries } from "@/lib/analytics";
import { AreaTotal } from "@/components/Charts";
import PeriodPicker from "@/components/PeriodPicker";
import { PROMOTIONS, formatEur, type PromotionKey } from "@/lib/config";
import { promote } from "@/app/actions/account";

export default async function ListingStats({ params, searchParams }: PageProps<"/[locale]/account/l/[id]">) {
  const { locale, id } = await params;
  const sp = await searchParams;
  const u = await requireUser(locale);
  const full = await getListingFull(Number(id) || 0);
  if (!full || full.listing.userId !== u.id) notFound();
  const l = full.listing;
  const t = getDict(locale);
  const p = parsePeriod(sp);
  const rows = await eventsByDay([l.id], p);
  const base = `/${locale}/account/l/${l.id}`;
  const fmt = (d: Date | null) => (d ? d.toLocaleDateString("uk-UA") : "");

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="eyebrow">{t.cab.listingStats}</p>
          <h2 className="h-serif mt-1 text-3xl"><Link href={`/${locale}/l/${l.id}`} className="hover:text-gold-2">{l.title}</Link></h2>
          <p className="mt-1 text-sm text-muted">{t.account.status[l.status]} · 👁 {l.views} · ☎ {l.phoneViews}</p>
        </div>
        <Link href={`/${locale}/account/edit/${l.id}`} className="btn-ghost btn-sm">{t.account.edit}</Link>
      </div>
      {sp.promoted && <p className="rounded-xl border border-ok/40 bg-ok/10 p-4 text-sm text-ok">{t.cab.promoteDone}</p>}

      <section className="card p-6">
        <PeriodPicker base={base} days={p.days} from={p.from.toISOString().slice(0, 10)} to={p.to.toISOString().slice(0, 10)} t={t.cab} />
        <div className="mt-6"><AreaTotal data={totalSeries(rows, p)} series={[{ key: "view", name: t.cab.views }, { key: "phone_view", name: t.cab.phoneViews }, { key: "favorite", name: t.cab.favorites }]} /></div>
      </section>

      {l.status === "active" && (
        <section>
          <h2 className="h-serif text-3xl">{t.promo.title}</h2>
          <p className="mt-1 text-sm text-muted">
            {isVip(l) && <>VIP {t.cab.until} {fmt(l.vipUntil)} · </>}
            {isHighlighted(l) && <>✦ {t.cab.until} {fmt(l.highlightUntil)} · </>}
            {l.chatEnabled && <>✉ ✓</>}
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {(Object.keys(PROMOTIONS) as PromotionKey[]).map((k) => (
              <form key={k} action={promote} className={`card flex flex-col justify-between gap-4 p-5 ${k === "bundle" ? "ring-1 ring-gold/70" : ""}`}>
                <input type="hidden" name="id" value={l.id} /><input type="hidden" name="locale" value={locale} /><input type="hidden" name="kind" value={k} />
                <p className="text-sm">{t.promo[k]}</p>
                <div>
                  <p className="h-serif gold-text text-3xl">{formatEur(PROMOTIONS[k].priceCents)}</p>
                  <button className="btn-gold btn-sm mt-3 w-full">{t.promo.buy}</button>
                </div>
              </form>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
