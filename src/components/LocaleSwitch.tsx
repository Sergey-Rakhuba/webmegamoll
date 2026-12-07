"use client";
import { usePathname } from "next/navigation";
import Link from "next/link";

const LABELS: Record<string, string> = { ro: "RO", ru: "RU", uk: "UA" };

export default function LocaleSwitch({ locale }: { locale: string }) {
  const path = usePathname() ?? `/${locale}`;
  const rest = path.split("/").slice(2).join("/");
  return (
    <div className="flex rounded-full border border-line p-0.5 text-[11px] font-semibold">
      {Object.keys(LABELS).map((l) => (
        <Link
          key={l}
          href={`/${l}/${rest}`}
          onClick={() => { document.cookie = `wm_locale=${l};path=/;max-age=31536000`; }}
          className={`rounded-full px-2 py-1 ${l === locale ? "bg-gold text-ink" : "text-muted hover:text-ivory"}`}
        >
          {LABELS[l]}
        </Link>
      ))}
    </div>
  );
}
