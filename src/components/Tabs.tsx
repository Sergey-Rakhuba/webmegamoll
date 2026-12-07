"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Tabs({ items }: { items: { href: string; label: string; exact?: boolean }[] }) {
  const path = usePathname();
  return (
    <nav className="-mx-4 flex gap-1 overflow-x-auto border-b border-line px-4">
      {items.map((it) => {
        const active = it.exact ? path === it.href : path.startsWith(it.href);
        return (
          <Link key={it.href} href={it.href} className={`relative whitespace-nowrap px-4 py-3 text-sm transition ${active ? "text-gold-2" : "text-muted hover:text-ivory"}`}>
            {it.label}
            {active && <span className="gold-rule absolute inset-x-2 -bottom-px h-px" />}
          </Link>
        );
      })}
    </nav>
  );
}
