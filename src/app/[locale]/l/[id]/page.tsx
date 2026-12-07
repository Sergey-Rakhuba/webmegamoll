import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { events, favorites, listings } from "@/db/schema";
import { getListingFull, isVip, searchListings } from "@/lib/data";
import { getDict, tr } from "@/lib/i18n";
import { getUser, isStaff } from "@/lib/session";
import { COUNTRIES, formatPrice } from "@/lib/config";
import Gallery from "@/components/Gallery";
import AdSlot from "@/components/AdSlot";
import ListingCard from "@/components/ListingCard";
import { FavButton, PhoneButton } from "@/components/ListingActions";

export async function generateMetadata({ params }: PageProps<"/[locale]/l/[id]">) {
  const { id } = await params;
  const full = await getListingFull(Number(id) || 0);
  return full?.listing.status === "active" ? { title: full.listing.title, description: full.listing.description.slice(0, 160) } : {};
}

export default async function ListingPage({ params }: PageProps<"/[locale]/l/[id]">) {
  const { locale, id } = await params;
  const t = getDict(locale);
  const full = await getListingFull(Number(id) || 0);
  if (!full) notFound();
  const { listing: l, photos, seller, category } = full;
  const user = await getUser();
  const owner = user?.id === l.userId;
  if (l.status !== "active" && !owner && !isStaff(user)) {
    return <p className="mx-auto max-w-xl px-4 py-24 text-center text-muted">{t.listing.notFound}</p>;
  }

  if (l.status === "active" && !owner) {
    await db.update(listings).set({ views: sql`${listings.views} + 1` }).where(eq(listings.id, l.id));
    await db.insert(events).values({ type: "view", listingId: l.id, categoryId: l.categoryId, userId: user?.id ?? null });
  }
  const isFav = user ? (await db.select().from(favorites).where(and(eq(favorites.userId, user.id), eq(favorites.listingId, l.id))).limit(1)).length > 0 : false;
  const similar = (await searchListings({ categoryIds: [l.categoryId], limit: 5 })).items.filter((x) => x.id !== l.id).slice(0, 4);
  const country = COUNTRIES.find((c) => c.code === l.country);
  const fields = category?.fields ?? [];
  const attrs = (l.attrs ?? {}) as Record<string, unknown>;
  const fmtAttr = (key: string, v: unknown) => {
    const f = fields.find((x) => x.key === key);
    if (!f) return String(v);
    if (f.type === "bool") return v ? t.form.yes : t.form.no;
    if (f.type === "select") return tr(f.options?.find((o) => o.value === String(v))?.label, locale) || String(v);
    return `${typeof v === "number" ? v.toLocaleString("ro-MD") : v}${f.unit ? ` ${f.unit}` : ""}`;
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      {l.status !== "active" && (
        <p className="mb-6 rounded-xl border border-warn/40 bg-warn/10 p-4 text-sm text-warn">
          {t.account.status[l.status]}{l.rejectReason ? ` — ${l.rejectReason}` : ""}
        </p>
      )}
      <nav className="text-xs text-muted">
        <Link href={`/${locale}`} className="hover:text-gold">webmegamoll</Link>
        {category && <> / <Link href={`/${locale}/c/${category.slug}`} className="hover:text-gold">{tr(category.name, locale)}</Link></>}
      </nav>

      <div className="mt-4 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0">
          <Gallery photos={photos} alt={l.title} />
          <div className="mt-6"><AdSlot slotKey="listing" locale={locale} /></div>

          {Object.keys(attrs).length > 0 && (
            <section className="mt-8">
              <h2 className="h-serif text-3xl">{t.listing.details}</h2>
              <dl className="mt-4 grid gap-x-8 sm:grid-cols-2">
                {l.condition && (
                  <div className="flex justify-between border-b border-line/70 py-2.5 text-sm"><dt className="text-muted">{t.catalog.condition}</dt><dd>{t.listing.condition[l.condition as "new" | "used"] ?? l.condition}</dd></div>
                )}
                {Object.entries(attrs).map(([k, v]) => (
                  <div key={k} className="flex justify-between border-b border-line/70 py-2.5 text-sm">
                    <dt className="text-muted">{tr(fields.find((f) => f.key === k)?.label, locale) || k}</dt>
                    <dd>{fmtAttr(k, v)}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          <section className="mt-8">
            <h2 className="h-serif text-3xl">{t.listing.description}</h2>
            <p className="mt-4 whitespace-pre-line leading-relaxed text-ivory/85">{l.description}</p>
          </section>

          {l.socialLinks && l.socialLinks.length > 0 && (
            <section className="mt-8">
              <h2 className="h-serif text-2xl">{t.listing.social}</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {l.socialLinks.map((s) => (
                  <li key={s}><a href={s} target="_blank" rel="nofollow noopener ugc" className="btn-ghost btn-sm">{new URL(s).hostname.replace("www.", "")} ↗</a></li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="space-y-4">
          <div className={`card p-6 ${isVip(l) ? "ring-1 ring-gold/70" : ""}`}>
            {isVip(l) && <span className="badge mb-3 bg-gold text-ink">{t.listing.vip}</span>}
            <h1 className="h-serif text-3xl leading-tight">{l.title}</h1>
            <p className="h-serif gold-text mt-3 text-5xl">{formatPrice(l.price, l.currency, locale) ?? t.listing.negotiable}</p>
            <p className="mt-3 text-sm text-muted">{country?.flag} {l.city} · {l.views} {t.listing.views}</p>
            {l.publishedAt && <p className="text-xs text-muted">{t.listing.published}: {l.publishedAt.toLocaleDateString(locale === "uk" ? "uk-UA" : locale === "ru" ? "ru-RU" : "ro-MD")}</p>}
            <div className="mt-5 space-y-2">
              {l.status === "active" && <PhoneButton id={l.id} label={t.listing.showPhone} />}
              {l.chatEnabled && <Link href={`/${locale}/login?next=/${locale}/l/${l.id}`} className="btn-ghost w-full">✉ {t.listing.chat}</Link>}
              <FavButton id={l.id} locale={locale} initial={isFav} label={t.listing.favorite} />
            </div>
          </div>
          <div className="card p-6">
            <p className="eyebrow">{t.listing.seller}</p>
            <p className="h-serif mt-2 text-2xl">{seller?.companyName || seller?.name || "—"}</p>
            {seller?.verifiedSeller && <span className="badge mt-2 border border-gold/50 text-gold-2">✓ {t.listing.verified}</span>}
            {seller && <p className="mt-2 text-xs text-muted">{t.listing.memberSince} {seller.createdAt.getFullYear()}</p>}
          </div>
          <AdSlot slotKey="sidebar" locale={locale} className="hidden lg:block" />
        </aside>
      </div>

      {similar.length > 0 && (
        <section className="mt-16">
          <h2 className="h-serif text-4xl">{t.listing.similar}</h2>
          <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">{similar.map((s) => <ListingCard key={s.id} l={s} locale={locale} />)}</div>
        </section>
      )}
    </div>
  );
}
