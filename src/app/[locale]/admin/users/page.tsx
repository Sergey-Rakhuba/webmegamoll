import { desc, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { adminUser } from "@/app/actions/admin";
import { formatEur } from "@/lib/config";

export default async function AdminUsers({ params, searchParams }: PageProps<"/[locale]/admin/users">) {
  const { locale } = await params;
  const q = String((await searchParams).q ?? "").trim();
  const rows = await db.select({
    u: users,
    listings: sql<number>`(select count(*)::int from listings where user_id = ${users.id})`,
  }).from(users).where(q ? or(ilike(users.phone, `%${q}%`), ilike(users.name, `%${q}%`), ilike(users.companyName, `%${q}%`)) : undefined)
    .orderBy(desc(users.createdAt)).limit(200);
  const hidden = (id: string) => (<><input type="hidden" name="id" value={id} /><input type="hidden" name="locale" value={locale} /></>);
  return (
    <div className="space-y-4">
      <form className="flex gap-2"><input name="q" defaultValue={q} placeholder="Телефон, ім'я або компанія" className="input max-w-sm" /><button className="btn-ghost btn-sm">Знайти</button></form>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[980px] text-sm">
          <thead><tr className="text-left text-xs text-muted"><th className="px-4 py-3 font-normal">Користувач</th><th className="font-normal">Тип</th><th className="font-normal">Оголош.</th><th className="font-normal">Баланс</th><th className="font-normal">Роль</th><th className="font-normal">Статус</th><th className="px-4 font-normal">Коригування балансу</th></tr></thead>
          <tbody>
            {rows.map(({ u, listings: n }) => (
              <tr key={u.id} className={`border-t border-line ${u.blocked ? "opacity-50" : ""}`}>
                <td className="px-4 py-2">{u.companyName || u.name || "—"}<br /><span className="text-xs text-muted">{u.phone} · {u.createdAt.toLocaleDateString("uk-UA")}</span></td>
                <td className="text-xs">{u.accountType === "business" ? "Компанія" : "Приватна"}</td>
                <td>{n}</td>
                <td className="text-gold">{formatEur(u.balanceCents)}</td>
                <td>
                  <form action={adminUser} className="flex gap-1">{hidden(u.id)}<input type="hidden" name="op" value="role" />
                    <select name="role" defaultValue={u.role} className="input py-1 text-xs"><option>user</option><option>moderator</option><option>admin</option></select>
                    <button className="btn-ghost btn-sm">✓</button>
                  </form>
                </td>
                <td>
                  <form action={adminUser} className="flex flex-wrap gap-1">{hidden(u.id)}
                    <button name="op" value="verify" className={`btn-sm rounded-full border px-3 py-1 text-xs ${u.verifiedSeller ? "border-gold text-gold" : "border-line text-muted"}`}>{u.verifiedSeller ? "✓ Перевірений" : "Перевірити"}</button>
                    <button name="op" value="block" className={`btn-sm rounded-full border px-3 py-1 text-xs ${u.blocked ? "border-bad text-bad" : "border-line text-muted"}`}>{u.blocked ? "Розблокувати" : "Блок"}</button>
                  </form>
                </td>
                <td className="px-4">
                  <form action={adminUser} className="flex gap-1">{hidden(u.id)}<input type="hidden" name="op" value="balance" />
                    <input name="amount" type="number" step="0.01" placeholder="± €" className="input w-24 py-1 text-xs" />
                    <input name="note" placeholder="причина" className="input w-28 py-1 text-xs" />
                    <button className="btn-ghost btn-sm">OK</button>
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
