import Link from "next/link";
import Hero from "@/components/Hero";
import AdSlot from "@/components/AdSlot";
import ListingCard from "@/components/ListingCard";
import CategoryIcon from "@/components/CategoryIcon";
import Reveal from "@/components/Reveal";
import { getDict, tr } from "@/lib/i18n";
import { getCategoryTree, searchListings, siteStats } from "@/lib/data";

export default async function Home({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  const t = getDict(locale);
  const [tree, stats, vip, fresh] = await Promise.all([
    getCategoryTree(),
    siteStats(),
    searchListings({ vipOnly: true, limit: 8 }),
    searchListings({ sort: "new", limit: 12 }),
  ]);

  return (
    <>
      <Hero locale={locale} t={t.home} stats={stats} />

      <div className="mx-auto max-w-7xl px-4 pt-10"><AdSlot slotKey="top" locale={locale} /></div>

      <section className="mx-auto max-w-7xl px-4 pt-16">
        <Reveal><SectionTitle>{t.home.categories}</SectionTitle></Reveal>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {tree.map((c, i) => (
            <Reveal key={c.id} delay={i * 0.03}>
              <Link href={`/${locale}/c/${c.slug}`} className="card group flex h-full flex-col items-center gap-3 px-3 py-6 text-center transition hover:border-gold/60 hover:bg-ink-3">
                <span className="grid h-14 w-14 place-items-center rounded-full border border-gold/30 text-gold transition duration-500 group-hover:rotate-[360deg] group-hover:border-gold group-hover:text-gold-2">
                  <CategoryIcon name={c.icon} />
                </span>
                <span className="text-sm">{tr(c.name, locale)}</span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {vip.items.length > 0 && (
        <section className="relative mt-20 border-y border-gold/20 bg-gradient-to-b from-felt/30 via-ink-2 to-ink py-14">
          <div className="mx-auto max-w-7xl px-4">
            <Reveal><SectionTitle accent>{t.home.vip}</SectionTitle></Reveal>
            <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
              {vip.items.map((l, i) => <Reveal key={l.id} delay={i * 0.05}><ListingCard l={l} locale={locale} priority={i < 4} /></Reveal>)}
            </div>
          </div>
        </section>
      )}

      <section className="mx-auto grid max-w-7xl gap-8 px-4 pt-16 lg:grid-cols-[1fr_300px]">
        <div>
          <Reveal><SectionTitle>{t.home.fresh}</SectionTitle></Reveal>
          <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3">
            {fresh.items.slice(0, 6).map((l) => <ListingCard key={l.id} l={l} locale={locale} />)}
            <div className="col-span-2 md:col-span-3"><AdSlot slotKey="feed" locale={locale} /></div>
            {fresh.items.slice(6).map((l) => <ListingCard key={l.id} l={l} locale={locale} />)}
          </div>
          <div className="mt-8 text-center"><Link href={`/${locale}/search`} className="btn-ghost">{t.home.cta2} →</Link></div>
        </div>
        <aside className="hidden lg:block"><div className="sticky top-24"><AdSlot slotKey="sidebar" locale={locale} /></div></aside>
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-24">
        <div className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-3">
          {t.home.trust.map((x, i) => (
            <Reveal key={i} delay={i * 0.1} className="bg-ink-2 p-8">
              <span className="h-serif gold-text text-5xl">{["I", "II", "III"][i]}</span>
              <h3 className="h-serif mt-4 text-2xl">{x.t}</h3>
              <p className="mt-2 text-sm text-muted">{x.d}</p>
            </Reveal>
          ))}
        </div>
      </section>
    </>
  );
}

function SectionTitle({ children, accent = false }: { children: React.ReactNode; accent?: boolean }) {
  return (
    <div className="flex items-center gap-4">
      <h2 className={`h-serif text-4xl md:text-5xl ${accent ? "gold-text" : ""}`}>{children}</h2>
      <span className="gold-rule h-px flex-1 opacity-60" />
    </div>
  );
}
