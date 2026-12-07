import Link from "next/link";
import { and, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { listings, users } from "@/db/schema";
import { adminListing } from "@/app/actions/admin";
import { formatPrice } from "@/lib/config";
import ConfirmButton from "@/components/ConfirmButton";

const STATUSES = ["active", "pending_moderation", "pending_payment", "rejected", "archived", "expired", "draft"] as const;

export default async function AdminListings({ params, searchParams }: PageProps<"/[locale]/admin/listings">) {
  const { locale } = await params;
  const sp = await searchParams;
  const q = String(sp.q ?? "").trim();
  const st = STATUSES.find((s) => s === sp.status);
  const where: SQL[] = [];
  if (st) where.push(eq(listings.status, st));
  if (q) where.push(or(ilike(listings.title, `%${q}%`), ilike(users.phone, `%${q}%`), eq(listings.id, Number(q) || -1))!);
  const rows = await db.select({ l: listings, u: users }).from(listings).innerJoin(users, eq(users.id, listings.userId))
    .where(where.length ? and(...where) : undefined).orderBy(desc(listings.updatedAt)).limit(200);
  return (
    <div className="space-y-4">
      <form className="flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="Назва, телефон або №" className="input max-w-xs" />
        <select name="status" defaultValue={st ?? ""} className="input max-w-52">
          <option value="">Усі статуси</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <button className="btn-ghost btn-sm">Фільтр</button>
      </form>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[820px] text-sm">
          <thead><tr className="text-left text-xs text-muted"><th className="px-4 py-3 font-normal">№</th><th className="font-normal">Оголошення</th><th className="font-normal">Продавець</th><th className="font-normal">Статус</th><th className="font-normal">👁 / ☎</th><th className="px-4 font-normal"></th></tr></thead>
          <tbody>
            {rows.map(({ l, u }) => (
              <tr key={l.id} className="border-t border-line">
                <td className="px-4 py-2 text-muted">{l.id}</td>
                <td className="max-w-72"><Link href={`/${locale}/l/${l.id}`} className="block truncate hover:text-gold">{l.title}</Link><span className="text-xs text-gold">{formatPrice(l.price, l.currency, locale)}</span></td>
                <td className="text-xs">{u.companyName || u.name}<br /><span className="text-muted">{u.phone}</span></td>
                <td className="text-xs">{l.status}</td>
                <td className="text-xs">{l.views} / {l.phoneViews}</td>
                <td className="px-4">
                  <form action={adminListing} className="flex justify-end gap-1">
                    <input type="hidden" name="id" value={l.id} /><input type="hidden" name="locale" value={locale} />
                    {l.status === "active" && <button name="op" value="vip" className="btn-ghost btn-sm">+VIP 7д</button>}
                    {l.status === "active" && <button name="op" value="archive" className="btn-ghost btn-sm">Зняти</button>}
                    <input type="hidden" name="op" value="delete" />
                    <ConfirmButton message="Видалити?" className="btn-ghost btn-sm text-bad">Видалити</ConfirmButton>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
