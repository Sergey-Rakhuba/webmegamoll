"use client";
import { useActionState, useState } from "react";
import { submitAd, type FormState } from "@/app/actions/account";
import type { Dict } from "@/lib/i18n";
import { formatEur } from "@/lib/config";

export default function AdForm({ locale, slots, t, walletMsg }: { locale: string; slots: { id: number; name: string; price: number; size: string }[]; t: Dict["cab"]; walletMsg: string }) {
  const [state, action, pending] = useActionState(submitAd, {} as FormState);
  const [slotId, setSlotId] = useState(slots[0]?.id ?? 0);
  const [days, setDays] = useState(7);
  const slot = slots.find((s) => s.id === slotId);
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="card grid gap-4 p-6 md:grid-cols-2">
      <input type="hidden" name="locale" value={locale} />
      <div><label className="label">{t.slot}</label>
        <select name="slotId" value={slotId} onChange={(e) => setSlotId(Number(e.target.value))} className="input">
          {slots.map((s) => <option key={s.id} value={s.id}>{s.name} · {s.size}</option>)}
        </select></div>
      <div><label className="label">{t.days}</label><input name="days" type="number" min={1} max={90} value={days} onChange={(e) => setDays(Number(e.target.value))} className="input" /></div>
      <div><label className="label">{t.adTitle}</label><input name="title" required maxLength={120} className="input" />{fe.title && <p className="text-xs text-bad">{fe.title}</p>}</div>
      <div><label className="label">{t.link}</label><input name="linkUrl" required type="url" placeholder="https://" className="input" />{fe.linkUrl && <p className="text-xs text-bad">{fe.linkUrl}</p>}</div>
      <div><label className="label">{t.banner}</label><input name="banner" type="file" required accept="image/*" className="block w-full text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-gold file:px-4 file:py-2 file:text-ink" />{fe.banner && <p className="text-xs text-bad">{fe.banner}</p>}</div>
      <div><label className="label">{t.bannerMobile}</label><input name="bannerMobile" type="file" accept="image/*" className="block w-full text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-ink-3 file:px-4 file:py-2 file:text-ivory" /></div>
      <div className="flex flex-wrap items-center justify-between gap-4 md:col-span-2">
        <p className="h-serif gold-text text-3xl">{formatEur((slot?.price ?? 0) * days)}</p>
        {state.error?.startsWith("wallet:") && <p className="text-sm text-bad">{walletMsg} <a href={`/${locale}/account/wallet`} className="underline">→</a></p>}
        <button disabled={pending} className="btn-gold">{pending ? "…" : t.submitAd}</button>
      </div>
    </form>
  );
}
