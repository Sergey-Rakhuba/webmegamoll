import { redirect } from "next/navigation";
import { getUser } from "@/lib/session";
import { getDict } from "@/lib/i18n";
import LoginForm from "./LoginForm";

export default async function LoginPage({ params, searchParams }: PageProps<"/[locale]/login">) {
  const { locale } = await params;
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : "";
  if (await getUser()) redirect(next || `/${locale}/account`);
  const t = getDict(locale);
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <p className="eyebrow text-center">◆ webmegamoll ◆</p>
      <h1 className="h-serif mt-3 text-center text-5xl">{t.auth.title}</h1>
      <div className="gold-rule mx-auto my-6 h-px w-24" />
      <LoginForm locale={locale} next={next} t={t.auth} />
    </div>
  );
}
