import Link from "next/link";
import { getDict, tr } from "@/lib/i18n";
import { requireUser } from "@/lib/session";
import { getAllCategories, getUserListings, isVip } from "@/lib/data";
import { formatEur, formatPrice, isFuture } from "@/lib/config";
import { photoUrl } from "@/lib/photo-url";
import { deleteListing, payPlacement, setArchived } from "@/app/actions/account";
import ConfirmButton from "@/components/ConfirmButton";

const STATUS_COLOR: Record<string, string> = {
  active: "text-ok border-ok/40", pending_moderation: "text-warn border-warn/40", pending_payment: "text-gold border-gold/40",
  rejected: "text-bad border-bad/40", draft: "text-muted border-line", expired: "text-muted border-line", archived: "text-muted border-line",
};

export default async function MyListings({ params, searchParams }: PageProps<"/[locale]/account">) {
  const { locale } = await params;
  const sp = await searchParams;
  const u = await requireUser(locale);
  const t = getDict(locale);
  const [items, cats] = await Promise.all([getUserListings(u.id), getAllCategories()]);
  return (
    <div>
      {sp.paid && <p className="mb-6 rounded-xl border border-ok/40 bg-ok/10 p-4 text-sm text-ok">{t.cab.paid}</p>}
      {items.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-muted">{t.account.empty}</p>
          <Link href={`/${locale}/account/new`} className="btn-gold mt-6">+ {t.account.newListing}</Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((l) => {
            const cat = cats.find((c) => c.id === l.categoryId);
            return (
              <li key={l.id} className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                <Link href={`/${locale}/l/${l.id}`} className="h-24 w-32 shrink-0 overflow-hidden rounded-lg bg-ink-3">
                  {l.photo && <img src={photoUrl(l.photo.base, "sm")} alt="" className="h-full w-full object-cover" />}
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`badge border ${STATUS_COLOR[l.status]}`}>{t.account.status[l.status]}</span>
                    {isVip(l) && <span className="badge bg-gold text-ink">VIP</span>}
                    <span className="text-xs text-muted">{tr(cat?.name, locale)}</span>
                  </div>
                  <Link href={`/${locale}/l/${l.id}`} className="mt-1 block truncate text-lg hover:text-gold-2">{l.title}</Link>
                  <p className="text-sm text-gold">{formatPrice(l.price, l.currency, locale) ?? t.listing.negotiable}</p>
                  <p className="text-xs text-muted">👁 {l.views} · ☎ {l.phoneViews}{l.expiresAt && l.status === "active" ? ` · ${t.cab.until} ${l.expiresAt.toLocaleDateString("uk-UA")}` : ""}</p>
                  {l.status === "rejected" && l.rejectReason && <p className="mt-1 text-xs text-bad">{t.account.rejectReason}: {l.rejectReason}</p>}
                </div>
                <div className="flex flex-wrap gap-2 sm:justify-end">
                  {["pending_payment", "expired", "archived"].includes(l.status) && (
                    <form action={payPlacement}>
                      <input type="hidden" name="id" value={l.id} /><input type="hidden" name="locale" value={locale} />
                      <button className="btn-gold btn-sm">
                        {l.status === "archived" && isFuture(l.expiresAt) ? t.account.activate : `${t.account.pay} · ${formatEur(cat?.placementPriceCents ?? 0)}`}
                      </button>
                    </form>
                  )}
                  {l.status === "active" && <Link href={`/${locale}/account/l/${l.id}`} className="btn-gold btn-sm">★ {t.account.promote}</Link>}
                  <Link href={`/${locale}/account/l/${l.id}`} className="btn-ghost btn-sm">{t.account.stats}</Link>
                  <Link href={`/${locale}/account/edit/${l.id}`} className="btn-ghost btn-sm">{t.account.edit}</Link>
                  {l.status === "active" && (
                    <form action={setArchived}>
                      <input type="hidden" name="id" value={l.id} /><input type="hidden" name="locale" value={locale} />
                      <button className="btn-ghost btn-sm">{t.account.deactivate}</button>
                    </form>
                  )}
                  <form action={deleteListing}>
                    <input type="hidden" name="id" value={l.id} /><input type="hidden" name="locale" value={locale} />
                    <ConfirmButton message={t.account.confirmDelete} className="btn-ghost btn-sm text-bad">{t.account.delete}</ConfirmButton>
                  </form>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
