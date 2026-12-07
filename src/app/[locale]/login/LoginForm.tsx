"use client";
import { useActionState } from "react";
import Link from "next/link";
import { requestCode, verifyCode, type AuthState } from "@/app/actions/auth";
import type { Dict } from "@/lib/i18n";

export default function LoginForm({ locale, next, t }: { locale: string; next: string; t: Dict["auth"] }) {
  const [s1, send, sending] = useActionState(requestCode, { step: "phone" } as AuthState);
  const [s2, verify, verifying] = useActionState(verifyCode, { step: "code" } as AuthState);

  if (s1.step === "phone") {
    return (
      <form action={send} className="card space-y-4 p-6">
        <p className="text-sm text-muted">{t.lead}</p>
        <input type="hidden" name="locale" value={locale} />
        <label className="label" htmlFor="phone">{t.phone}</label>
        <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" required placeholder="+373 69 123 456" defaultValue={s1.phone} className="input" />
        {s1.error && <p className="text-sm text-bad">{s1.error}</p>}
        <button disabled={sending} className="btn-gold w-full">{sending ? "…" : t.sendCode}</button>
      </form>
    );
  }

  return (
    <form action={verify} className="card space-y-4 p-6">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="next" value={next} />
      <input type="hidden" name="phone" value={s1.phone} />
      <p className="text-sm text-muted">{s1.phone}</p>
      {s1.devCode && (
        <p className="rounded-lg border border-warn/40 bg-warn/10 p-3 text-sm text-warn">
          {t.devCode}: <b className="font-mono text-base tracking-widest">{s1.devCode}</b>
        </p>
      )}
      <label className="label" htmlFor="code">{t.code}</label>
      <input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required className="input text-center font-mono text-2xl tracking-[.5em]" />
      {s1.isNew && (
        <>
          <label className="label" htmlFor="name">{t.name}</label>
          <input id="name" name="name" className="input" maxLength={80} />
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" name="consentTerms" required className="mt-1 accent-[#c9a45c]" />
            <span>{t.consentTerms} — <Link href={`/${locale}/rules`} target="_blank" className="text-gold underline">↗</Link></span>
          </label>
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" name="consentData" required className="mt-1 accent-[#c9a45c]" />
            <span>{t.consentData} — <Link href={`/${locale}/privacy`} target="_blank" className="text-gold underline">↗</Link></span>
          </label>
        </>
      )}
      {s2.error && <p className="text-sm text-bad">{s2.error}</p>}
      <button disabled={verifying} className="btn-gold w-full">{verifying ? "…" : t.verify}</button>
    </form>
  );
}
