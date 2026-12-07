import Link from "next/link";
import { asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { adPlacements, adSlots, categories, listingPhotos, listings, users } from "@/db/schema";
import { moderate, adminPlacement } from "@/app/actions/admin";
import { photoUrl } from "@/lib/photo-url";
import { formatPrice } from "@/lib/config";
import { tr } from "@/lib/i18n";

export default async function Moderation({ params }: PageProps<"/[locale]/admin/moderation">) {
  const { locale } = await params;
  const rows = await db.select({ l: listings, seller: users, cat: categories }).from(listings)
    .innerJoin(users, eq(users.id, listings.userId)).innerJoin(categories, eq(categories.id, listings.categoryId))
    .where(eq(listings.status, "pending_moderation")).orderBy(asc(listings.updatedAt));
  const photos = rows.length ? await db.select().from(listingPhotos).where(inArray(listingPhotos.listingId, rows.map((r) => r.l.id))).orderBy(asc(listingPhotos.sort)) : [];
  const ads = await db.select({ p: adPlacements, slot: adSlots, user: users }).from(adPlacements)
    .innerJoin(adSlots, eq(adSlots.id, adPlacements.slotId)).innerJoin(users, eq(users.id, adPlacements.userId))
    .where(eq(adPlacements.active, false));
  const pendingAds = ads.filter((a) => !a.p.startsAt);

  return (
    <div className="space-y-10">
      <section>
        <h2 className="h-serif text-3xl">Оголошення на перевірці · {rows.length}</h2>
        {rows.length === 0 && <p className="card mt-4 p-8 text-center text-muted">Черга порожня ✓</p>}
        <ul className="mt-4 space-y-4">
          {rows.map(({ l, seller, cat }) => (
            <li key={l.id} className="card grid gap-5 p-5 lg:grid-cols-[1fr_320px]">
              <div className="min-w-0">
                <p className="text-xs text-muted">#{l.id} · {tr(cat.name, locale)} · {seller.companyName || seller.name} ({seller.phone}){seller.verifiedSeller ? " · ✓ перевірений" : ""}</p>
                <Link href={`/${locale}/l/${l.id}`} target="_blank" className="h-serif mt-1 block text-2xl hover:text-gold-2">{l.title} ↗</Link>
                <p className="text-gold">{formatPrice(l.price, l.currency, locale) ?? "договірна"} · {l.city}, {l.country}</p>
                <p className="mt-2 line-clamp-4 whitespace-pre-line text-sm text-ivory/80">{l.description}</p>
                <div className="mt-3 flex gap-2 overflow-x-auto">
                  {photos.filter((p) => p.listingId === l.id).map((p) => <img key={p.id} src={photoUrl(p.base, "sm")} alt="" className="h-20 w-28 shrink-0 rounded-lg object-cover" />)}
                </div>
                {Object.keys(l.attrs).length > 0 && <p className="mt-2 font-mono text-xs text-muted">{JSON.stringify(l.attrs)}</p>}
                {l.socialLinks.length > 0 && <p className="mt-1 text-xs text-muted">{l.socialLinks.join(" · ")}</p>}
              </div>
              <div className="space-y-3">
                <form action={moderate}>
                  <input type="hidden" name="id" value={l.id} /><input type="hidden" name="locale" value={locale} /><input type="hidden" name="action" value="approve" />
                  <button className="btn-gold w-full">✓ Схвалити й опублікувати</button>
                </form>
                <form action={moderate} className="space-y-2">
                  <input type="hidden" name="id" value={l.id} /><input type="hidden" name="locale" value={locale} /><input type="hidden" name="action" value="reject" />
                  <select name="reason" className="input text-sm" defaultValue="">
                    <option value="" disabled>Причина відхилення…</option>
                    <option>Фото не відповідають товару</option>
                    <option>Заборонений товар або послуга</option>
                    <option>Неправильна категорія</option>
                    <option>Контакти або посилання в тексті/фото</option>
                    <option>Неповний або оманливий опис</option>
                    <option>Дублікат оголошення</option>
                  </select>
                  <button className="btn-ghost w-full text-bad">✕ Відхилити</button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="h-serif text-3xl">Банери рекламодавців · {pendingAds.length}</h2>
        {pendingAds.length === 0 && <p className="card mt-4 p-8 text-center text-muted">Немає банерів на перевірці</p>}
        <ul className="mt-4 space-y-3">
          {pendingAds.map(({ p, slot, user }) => (
            <li key={p.id} className="card flex flex-wrap items-center gap-4 p-4">
              {p.imagePath && <img src={p.imagePath} alt="" className="h-24 max-w-xs rounded bg-ink-3 object-contain" />}
              <div className="min-w-0 flex-1 text-sm">
                <p className="text-lg">{p.title}</p>
                <p className="text-muted">{slot.name} · {p.paidDays} дн. · {user.companyName || user.name} ({user.phone})</p>
                <a href={p.linkUrl ?? "#"} target="_blank" rel="noopener" className="text-xs text-gold underline">{p.linkUrl}</a>
              </div>
              <form action={adminPlacement} className="flex gap-2">
                <input type="hidden" name="id" value={p.id} /><input type="hidden" name="locale" value={locale} />
                <button name="op" value="approve" className="btn-gold btn-sm">✓ Запустити</button>
                <button name="op" value="reject" className="btn-ghost btn-sm text-bad">✕ Відхилити з поверненням коштів</button>
              </form>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
