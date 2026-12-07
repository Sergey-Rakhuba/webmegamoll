import Link from "next/link";
import type { Dict } from "@/lib/i18n";

export default function PeriodPicker({ base, days, from, to, t, extra = {} }: { base: string; days: number | null; from: string; to: string; t: Dict["cab"]; extra?: Record<string, string> }) {
  const q = (o: Record<string, string>) => `${base}?${new URLSearchParams({ ...extra, ...o })}`;
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="flex rounded-full border border-line p-1 text-sm">
        {[7, 30, 90].map((d) => (
          <Link key={d} href={q({ days: String(d) })} className={`rounded-full px-3 py-1 ${days === d ? "bg-gold text-ink" : "text-muted hover:text-ivory"}`}>
            {t[`days${d}` as "days7"]}
          </Link>
        ))}
      </div>
      <form action={base} className="flex flex-wrap items-end gap-2 text-sm">
        {Object.entries(extra).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
        <label className="text-xs text-muted">{t.from}<input type="date" name="from" defaultValue={from} className="input mt-1 py-1.5" /></label>
        <label className="text-xs text-muted">{t.to}<input type="date" name="to" defaultValue={to} className="input mt-1 py-1.5" /></label>
        <button className="btn-ghost btn-sm">{t.show}</button>
      </form>
    </div>
  );
}
