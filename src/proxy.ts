import { NextResponse, type NextRequest } from "next/server";

const LOCALES = ["ro", "ru", "uk"];

/** Перенаправляє / та шляхи без мови на мовну версію (за cookie або Accept-Language). */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const first = pathname.split("/")[1];
  if (LOCALES.includes(first)) return NextResponse.next();

  const fromCookie = request.cookies.get("wm_locale")?.value;
  const accept = request.headers.get("accept-language") ?? "";
  const guess = accept.startsWith("uk") ? "uk" : accept.startsWith("ru") ? "ru" : "ro";
  const locale = fromCookie && LOCALES.includes(fromCookie) ? fromCookie : guess;

  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next|api|uploads|favicon.ico|robots.txt|sitemap.xml|.*\\..*).*)"],
};
