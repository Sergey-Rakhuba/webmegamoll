import { getDict } from "@/lib/i18n";
import { requireUser } from "@/lib/session";
import { updateProfile } from "@/app/actions/account";

export default async function Profile({ params, searchParams }: PageProps<"/[locale]/account/profile">) {
  const { locale } = await params;
  const sp = await searchParams;
  const u = await requireUser(locale);
  const t = getDict(locale);
  return (
    <form action={updateProfile} className="card max-w-xl space-y-4 p-6">
      <input type="hidden" name="locale" value={locale} />
      {sp.ok && <p className="text-sm text-ok">{t.cab.saved}</p>}
      <div><label className="label">{t.auth.phone}</label><input disabled value={u.phone} className="input opacity-60" /></div>
      <div><label className="label">{t.auth.name}</label><input name="name" defaultValue={u.name ?? ""} className="input" /></div>
      <div><label className="label">E-mail</label><input name="email" type="email" defaultValue={u.email ?? ""} className="input" /></div>
      <div>
        <label className="label">{t.cab.accountType}</label>
        <select name="accountType" defaultValue={u.accountType} className="input">
          <option value="private">{t.catalog.private}</option>
          <option value="business">{t.catalog.business}</option>
        </select>
      </div>
      <div><label className="label">{t.cab.company}</label><input name="companyName" defaultValue={u.companyName ?? ""} className="input" /></div>
      {!u.verifiedSeller && <p className="text-xs text-muted">✓ {t.cab.verifyRequest}</p>}
      <button className="btn-gold">{t.cab.saveProfile}</button>
    </form>
  );
}
