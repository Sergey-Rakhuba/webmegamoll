"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { revealPhone, toggleFavorite } from "@/app/actions/listing-public";

export function PhoneButton({ id, label }: { id: number; label: string }) {
  const [phone, setPhone] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (phone) return <a href={`tel:${phone}`} className="btn-gold w-full font-mono text-lg tracking-wider">{phone}</a>;
  return (
    <button className="btn-gold w-full" disabled={pending} onClick={() => start(async () => setPhone(await revealPhone(id)))}>
      ☎ {pending ? "…" : label}
    </button>
  );
}

export function FavButton({ id, locale, initial, label }: { id: number; locale: string; initial: boolean; label: string }) {
  const [fav, setFav] = useState(initial);
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <button
      className={`btn-ghost w-full ${fav ? "border-gold text-gold" : ""}`}
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await toggleFavorite(id, locale);
          if ("needLogin" in r) router.push(`/${locale}/login?next=/${locale}/l/${id}`);
          else setFav(r.fav);
        })
      }
    >
      {fav ? "♥" : "♡"} {label}
    </button>
  );
}
