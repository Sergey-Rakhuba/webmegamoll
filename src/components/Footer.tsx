import Link from "next/link";
import Logo from "./Logo";
import AdSlot from "./AdSlot";
import { getDict } from "@/lib/i18n";

export default function Footer({ locale }: { locale: string }) {
  const t = getDict(locale);
  return (
    <footer className="mt-24 border-t border-line">
      <div className="mx-auto max-w-7xl px-4 py-8"><AdSlot slotKey="bottom" locale={locale} /></div>
      <div className="mx-auto grid max-w-7xl gap-8 px-4 pb-12 md:grid-cols-[2fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-sm text-sm text-muted">{t.footer.about}</p>
        </div>
        <ul className="space-y-2 text-sm text-muted">
          <li><Link className="hover:text-gold-2" href={`/${locale}/rules`}>{t.footer.rules}</Link></li>
          <li><Link className="hover:text-gold-2" href={`/${locale}/privacy`}>{t.footer.privacy}</Link></li>
        </ul>
        <ul className="space-y-2 text-sm text-muted">
          <li><Link className="hover:text-gold-2" href={`/${locale}/account`}>{t.footer.advertise}</Link></li>
          <li><Link className="hover:text-gold-2" href={`/${locale}/account`}>{t.footer.business}</Link></li>
        </ul>
      </div>
      <div className="gold-rule opacity-40" />
      <p className="py-6 text-center text-xs text-muted">© {new Date().getFullYear()} webmegamoll · {t.common.currencyNote}</p>
    </footer>
  );
}
