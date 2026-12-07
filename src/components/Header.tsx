import Link from "next/link";
import Logo from "./Logo";
import LocaleSwitch from "./LocaleSwitch";
import { getDict } from "@/lib/i18n";
import { getUser, isStaff } from "@/lib/session";
import { formatEur } from "@/lib/config";
import { logoutAction } from "@/app/actions/auth";

export default async function Header({ locale }: { locale: string }) {
  const t = getDict(locale);
  const user = await getUser();
  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-ink/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3 sm:gap-4">
        <Link href={`/${locale}`} aria-label="webmegamoll"><Logo /></Link>
        <form action={`/${locale}/search`} className="relative hidden flex-1 md:block">
          <input name="q" placeholder={t.nav.search} className="input rounded-full pl-5 pr-28" />
          <button className="btn-gold btn-sm absolute right-1 top-1/2 -translate-y-1/2">{t.nav.searchBtn}</button>
        </form>
        <nav className="ml-auto flex items-center gap-1 text-sm sm:gap-2">
          <div className="hidden sm:block"><LocaleSwitch locale={locale} /></div>
          {isStaff(user) && (
            <Link href={`/${locale}/admin`} className="hidden rounded-full px-3 py-2 text-muted hover:text-gold-2 sm:inline">{t.nav.admin}</Link>
          )}
          {user ? (
            <>
              <Link href={`/${locale}/account`} className="rounded-full px-3 py-2 text-muted hover:text-gold-2">
                {t.nav.account} <span className="hidden text-gold sm:inline">· {formatEur(user.balanceCents)}</span>
              </Link>
              <form action={logoutAction}>
                <input type="hidden" name="locale" value={locale} />
                <button className="hidden rounded-full px-3 py-2 text-muted hover:text-ivory sm:inline">{t.nav.logout}</button>
              </form>
            </>
          ) : (
            <Link href={`/${locale}/login`} className="rounded-full px-3 py-2 text-muted hover:text-gold-2">{t.nav.login}</Link>
          )}
          <Link href={`/${locale}/account/new`} className="btn-gold btn-sm" aria-label={t.nav.post}>+<span className="hidden sm:inline">&nbsp;{t.nav.post}</span></Link>
        </nav>
      </div>
      <div className="flex items-center gap-2 px-4 pb-3 md:hidden">
        <form action={`/${locale}/search`} className="flex-1">
          <input name="q" placeholder={t.nav.search} className="input rounded-full" />
        </form>
        <div className="sm:hidden"><LocaleSwitch locale={locale} /></div>
      </div>
    </header>
  );
}
