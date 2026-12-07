import { sql } from "drizzle-orm";
import { db } from "@/db";
import Tabs from "@/components/Tabs";
import { requireStaff } from "@/lib/session";

// Адмінка поки що українською (нею користується команда платформи).
export default async function AdminLayout({ children, params }: LayoutProps<"/[locale]/admin">) {
  const { locale } = await params;
  const u = await requireStaff(locale);
  const [{ n }] = await db.execute<{ n: number }>(sql`select count(*)::int as n from listings where status = 'pending_moderation'`);
  const b = `/${locale}/admin`;
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <p className="eyebrow">Панель адміністратора · {u.role}</p>
      <h1 className="h-serif mt-2 text-5xl">Керування <span className="gold-text">webmegamoll</span></h1>
      <div className="mt-6">
        <Tabs items={[
          { href: b, label: "Дашборд", exact: true },
          { href: `${b}/moderation`, label: `Модерація${n ? ` · ${n}` : ""}` },
          { href: `${b}/listings`, label: "Оголошення" },
          { href: `${b}/users`, label: "Користувачі" },
          { href: `${b}/categories`, label: "Категорії й ціни" },
          { href: `${b}/ads`, label: "Реклама" },
        ]} />
      </div>
      <div className="pt-8">{children}</div>
    </div>
  );
}
