import Tabs from "@/components/Tabs";
import { getDict } from "@/lib/i18n";
import { requireUser } from "@/lib/session";
import { formatEur } from "@/lib/config";

export default async function AccountLayout({ children, params }: LayoutProps<"/[locale]/account">) {
  const { locale } = await params;
  const u = await requireUser(locale, `/${locale}/account`);
  const t = getDict(locale);
  const b = `/${locale}/account`;
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">{t.account.title}</p>
          <h1 className="h-serif mt-2 text-4xl md:text-5xl">{u.companyName || u.name || u.phone}</h1>
          {u.verifiedSeller && <span className="badge mt-2 border border-gold/50 text-gold-2">✓ {t.listing.verified}</span>}
        </div>
        <div className="text-right">
          <p className="text-xs text-muted">{t.account.balance}</p>
          <p className="h-serif gold-text text-4xl">{formatEur(u.balanceCents)}</p>
        </div>
      </div>
      <div className="mt-6">
        <Tabs items={[
          { href: b, label: t.account.myListings, exact: true },
          { href: `${b}/new`, label: `+ ${t.account.newListing}` },
          { href: `${b}/analytics`, label: t.cab.analytics },
          { href: `${b}/wallet`, label: t.account.wallet },
          { href: `${b}/favorites`, label: t.account.favorites },
          { href: `${b}/ads`, label: t.cab.ads },
          { href: `${b}/profile`, label: t.cab.profile },
        ]} />
      </div>
      <div className="pt-8">{children}</div>
    </div>
  );
}
