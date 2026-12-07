import { asc } from "drizzle-orm";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { adminCategory } from "@/app/actions/admin";

export default async function AdminCategories({ params }: PageProps<"/[locale]/admin/categories">) {
  const { locale } = await params;
  const all = await db.select().from(categories).orderBy(asc(categories.sort));
  const ordered = all.filter((c) => !c.parentId).flatMap((top) => [top, ...all.filter((c) => c.parentId === top.id)]);
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">Ціна розміщення — за 30 днів, у євро. Поля категорії (JSON) визначають форму подачі та фільтри каталогу: type = select | number | text | bool, filter = true показує поле у фільтрах.</p>
      {ordered.map((c) => (
        <details key={c.id} className={`card ${c.parentId ? "ml-6" : ""}`}>
          <summary className="flex cursor-pointer items-center justify-between gap-4 p-4">
            <span>{c.parentId ? "↳ " : ""}{c.name.uk} <span className="text-xs text-muted">/{c.slug} · полів: {c.fields.length}</span></span>
            <span className="text-gold">{(c.placementPriceCents / 100).toFixed(2)} €</span>
          </summary>
          <form action={adminCategory} className="grid gap-3 border-t border-line p-4 md:grid-cols-4">
            <input type="hidden" name="id" value={c.id} /><input type="hidden" name="locale" value={locale} />
            <label className="text-xs text-muted">RO<input name="ro" defaultValue={c.name.ro} className="input mt-1" /></label>
            <label className="text-xs text-muted">RU<input name="ru" defaultValue={c.name.ru} className="input mt-1" /></label>
            <label className="text-xs text-muted">UA<input name="uk" defaultValue={c.name.uk} className="input mt-1" /></label>
            <label className="text-xs text-muted">Ціна, €<input name="price" type="number" step="0.01" min={0} defaultValue={(c.placementPriceCents / 100).toFixed(2)} className="input mt-1" /></label>
            <label className="text-xs text-muted md:col-span-4">Поля (JSON)
              <textarea name="fields" rows={6} defaultValue={JSON.stringify(c.fields, null, 1)} className="input mt-1 font-mono text-xs" />
            </label>
            <div className="md:col-span-4"><button className="btn-gold btn-sm">Зберегти</button></div>
          </form>
        </details>
      ))}
    </div>
  );
}
