import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { transactions } from "@/db/schema";
import { getDict } from "@/lib/i18n";
import { requireUser } from "@/lib/session";
import { TOPUP_PRESETS_CENTS, formatEur } from "@/lib/config";
import { topup } from "@/app/actions/account";

export default async function Wallet({ params, searchParams }: PageProps<"/[locale]/account/wallet">) {
  const { locale } = await params;
  const sp = await searchParams;
  const u = await requireUser(locale);
  const t = getDict(locale);
  const txs = await db.select().from(transactions).where(eq(transactions.userId, u.id)).orderBy(desc(transactions.createdAt)).limit(100);
  const need = Number(sp.need) || 0;
  return (
    <div className="grid gap-8 lg:grid-cols-[360px_1fr]">
      <div className="space-y-4">
        {sp.ok && <p className="rounded-xl border border-ok/40 bg-ok/10 p-4 text-sm text-ok">{t.cab.topupDone}</p>}
        {need > 0 && <p className="rounded-xl border border-bad/40 bg-bad/10 p-4 text-sm text-bad">{t.wallet.insufficient} ({formatEur(need)})</p>}
        <form action={topup} className="card space-y-4 p-6">
          <input type="hidden" name="locale" value={locale} />
          <h2 className="h-serif text-3xl">{t.wallet.topup}</h2>
          <div className="grid grid-cols-4 gap-2">
            {TOPUP_PRESETS_CENTS.map((c) => (
              <label key={c} className="cursor-pointer">
                <input type="radio" name="amount" value={c / 100} defaultChecked={c === 1000} className="peer sr-only" />
                <span className="block rounded-xl border border-line py-3 text-center text-sm peer-checked:border-gold peer-checked:bg-gold/10 peer-checked:text-gold-2">{c / 100} €</span>
              </label>
            ))}
          </div>
          <button className="btn-gold w-full">{t.wallet.topup}</button>
          <p className="text-xs text-warn">{t.wallet.stubNote}</p>
        </form>
      </div>
      <div className="card overflow-hidden">
        <h2 className="h-serif p-6 pb-2 text-3xl">{t.wallet.history}</h2>
        <table className="w-full text-sm">
          <tbody>
            {txs.map((x) => (
              <tr key={x.id} className="border-t border-line">
                <td className="px-6 py-3 text-muted">{x.createdAt.toLocaleString("uk-UA", { dateStyle: "short", timeStyle: "short" })}</td>
                <td>{t.wallet.kinds[x.kind]}{x.meta && typeof x.meta.kind === "string" ? ` · ${x.meta.kind}` : ""}</td>
                <td className={`px-6 text-right font-semibold ${x.amountCents > 0 ? "text-ok" : "text-ivory"}`}>{x.amountCents > 0 ? "+" : ""}{formatEur(x.amountCents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
