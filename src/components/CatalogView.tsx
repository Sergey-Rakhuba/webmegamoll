import Link from "next/link";
import AdSlot from "./AdSlot";
import ListingCard from "./ListingCard";
import { getDict, tr } from "@/lib/i18n";
import { COUNTRIES } from "@/lib/config";
import { getAllCategories, searchListings, type ListingQuery } from "@/lib/data";
import type { Category, CategoryField } from "@/db/schema";
import { db } from "@/db";
import { events } from "@/db/schema";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const PAGE = 24;

export default async function CatalogView({ locale, sp, category }: { locale: string; sp: SP; category: Category | null }) {
  const t = getDict(locale);
  const all = await getAllCategories();
  const children = category ? all.filter((c) => c.parentId === category.id) : all.filter((c) => c.parentId == null);
  const parent = category?.parentId ? all.find((c) => c.id === category.parentId) ?? null : null;
  const fields: CategoryField[] = (category?.fields ?? []).filter((f) => f.filter);

  const attrs: Record<string, string> = {};
  for (const [k, v] of Object.entries(sp)) if (k.startsWith("a_") && one(v)) attrs[k.slice(2)] = one(v);
  const page = Math.max(1, Number(one(sp.page)) || 1);
  const num = (v: string) => (v && !Number.isNaN(Number(v)) ? Number(v) : undefined);
  const q: ListingQuery = {
    categoryIds: category ? [category.id, ...children.map((c) => c.id)] : undefined,
    q: one(sp.q) || undefined,
    country: one(sp.country) || undefined,
    city: one(sp.city) || undefined,
    priceFrom: num(one(sp.priceFrom)),
    priceTo: num(one(sp.priceTo)),
    condition: one(sp.condition) || undefined,
    sellerType: one(sp.seller) || undefined,
    attrs,
    sort: (["new", "cheap", "expensive"].includes(one(sp.sort)) ? one(sp.sort) : undefined) as ListingQuery["sort"],
    limit: PAGE,
    offset: (page - 1) * PAGE,
  };
  const { items, total } = await searchListings(q);
  if (q.q) await db.insert(events).values({ type: "search", categoryId: category?.id ?? null, meta: { q: q.q } });

  const pages = Math.ceil(total / PAGE);
  const base = category ? `/${locale}/c/${category.slug}` : `/${locale}/search`;
  const qs = (p: number) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) if (k !== "page" && one(v)) u.set(k, one(v));
    if (p > 1) u.set("page", String(p));
    const s = u.toString();
    return s ? `${base}?${s}` : base;
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <nav className="text-xs text-muted">
        <Link href={`/${locale}`} className="hover:text-gold">webmegamoll</Link>
        {parent && <> / <Link href={`/${locale}/c/${parent.slug}`} className="hover:text-gold">{tr(parent.name, locale)}</Link></>}
        {category && <> / <span className="text-ivory">{tr(category.name, locale)}</span></>}
      </nav>
      <h1 className="h-serif mt-3 text-5xl">{category ? tr(category.name, locale) : q.q ? `«${q.q}»` : t.nav.allCategories}</h1>
      <p className="mt-2 text-sm text-muted">{t.catalog.found}: <b className="text-gold">{total}</b></p>

      {children.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-2">
          {children.map((c) => (
            <Link key={c.id} href={`/${locale}/c/${c.slug}`} className="rounded-full border border-line px-4 py-1.5 text-sm text-muted transition hover:border-gold hover:text-gold-2">{tr(c.name, locale)}</Link>
          ))}
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-[260px_1fr_300px]">
        <form className="card h-fit space-y-4 p-5" action={base}>
          <p className="eyebrow">{t.catalog.filters}</p>
          {!category && <input type="hidden" name="q" defaultValue={q.q} />}
          {category && (
            <div><label className="label">{t.nav.search}</label><input name="q" defaultValue={q.q} className="input" /></div>
          )}
          <div className="grid grid-cols-2 gap-2">
            <div><label className="label">{t.catalog.priceFrom}</label><input name="priceFrom" type="number" min={0} defaultValue={one(sp.priceFrom)} className="input" /></div>
            <div><label className="label">{t.catalog.priceTo}</label><input name="priceTo" type="number" min={0} defaultValue={one(sp.priceTo)} className="input" /></div>
          </div>
          <div>
            <label className="label">{t.nav.country}</label>
            <select name="country" defaultValue={one(sp.country)} className="input">
              <option value="">{t.catalog.any}</option>
              {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.flag} {c.code}</option>)}
            </select>
          </div>
          <div><label className="label">{t.catalog.city}</label><input name="city" defaultValue={one(sp.city)} className="input" /></div>
          <div>
            <label className="label">{t.catalog.condition}</label>
            <select name="condition" defaultValue={one(sp.condition)} className="input">
              <option value="">{t.catalog.any}</option>
              <option value="new">{t.listing.condition.new}</option>
              <option value="used">{t.listing.condition.used}</option>
            </select>
          </div>
          <div>
            <label className="label">{t.catalog.sellerType}</label>
            <select name="seller" defaultValue={one(sp.seller)} className="input">
              <option value="">{t.catalog.any}</option>
              <option value="private">{t.catalog.private}</option>
              <option value="business">{t.catalog.business}</option>
            </select>
          </div>
          {fields.map((f) => <FieldFilter key={f.key} f={f} sp={sp} locale={locale} anyLabel={t.catalog.any} yes={t.form.yes} />)}
          <div>
            <label className="label">{t.catalog.sort}</label>
            <select name="sort" defaultValue={one(sp.sort)} className="input">
              <option value="">{t.catalog.sortNew}</option>
              <option value="cheap">{t.catalog.sortCheap}</option>
              <option value="expensive">{t.catalog.sortExpensive}</option>
            </select>
          </div>
          <button className="btn-gold w-full">{t.catalog.apply}</button>
          <Link href={category ? base : `${base}${q.q ? `?q=${encodeURIComponent(q.q)}` : ""}`} className="block text-center text-xs text-muted hover:text-gold">{t.catalog.reset}</Link>
        </form>

        <div>
          {items.length === 0 ? (
            <p className="card p-10 text-center text-muted">{t.catalog.empty}</p>
          ) : (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
              {items.map((l, i) => (
                <ListingCardWithAd key={l.id} i={i} l={l} locale={locale} />
              ))}
            </div>
          )}
          {pages > 1 && (
            <div className="mt-8 flex flex-wrap justify-center gap-2">
              {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
                <Link key={p} href={qs(p)} className={`grid h-9 w-9 place-items-center rounded-full border text-sm ${p === page ? "border-gold bg-gold text-ink" : "border-line text-muted hover:border-gold"}`}>{p}</Link>
              ))}
            </div>
          )}
        </div>

        <aside className="hidden lg:block"><div className="sticky top-24"><AdSlot slotKey="sidebar" locale={locale} /></div></aside>
      </div>
    </div>
  );
}

function ListingCardWithAd({ i, l, locale }: { i: number; l: Parameters<typeof ListingCard>[0]["l"]; locale: string }) {
  return (
    <>
      {i === 9 && <div className="col-span-2 md:col-span-3"><AdSlot slotKey="feed" locale={locale} /></div>}
      <ListingCard l={l} locale={locale} />
    </>
  );
}

function FieldFilter({ f, sp, locale, anyLabel, yes }: { f: CategoryField; sp: SP; locale: string; anyLabel: string; yes: string }) {
  const label = <label className="label">{tr(f.label, locale)}{f.unit ? `, ${f.unit}` : ""}</label>;
  if (f.type === "number") {
    return (
      <div>
        {label}
        <div className="grid grid-cols-2 gap-2">
          <input name={`a_${f.key}_from`} type="number" placeholder="від / de la" defaultValue={one(sp[`a_${f.key}_from`])} className="input" />
          <input name={`a_${f.key}_to`} type="number" placeholder="до / până" defaultValue={one(sp[`a_${f.key}_to`])} className="input" />
        </div>
      </div>
    );
  }
  if (f.type === "bool") {
    return (
      <div>
        {label}
        <select name={`a_${f.key}`} defaultValue={one(sp[`a_${f.key}`])} className="input">
          <option value="">{anyLabel}</option>
          <option value="true">{yes}</option>
        </select>
      </div>
    );
  }
  if (f.type === "select") {
    return (
      <div>
        {label}
        <select name={`a_${f.key}`} defaultValue={one(sp[`a_${f.key}`])} className="input">
          <option value="">{anyLabel}</option>
          {f.options?.map((o) => <option key={o.value} value={o.value}>{tr(o.label, locale)}</option>)}
        </select>
      </div>
    );
  }
  return <div>{label}<input name={`a_${f.key}`} defaultValue={one(sp[`a_${f.key}`])} className="input" /></div>;
}
