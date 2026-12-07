import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { adPlacements, adSlots } from "@/db/schema";
import { adminPlacement, adminSlot } from "@/app/actions/admin";

export default async function AdminAds({ params }: PageProps<"/[locale]/admin/ads">) {
  const { locale } = await params;
  const slots = await db.select().from(adSlots).orderBy(asc(adSlots.id));
  const places = await db.select().from(adPlacements).orderBy(asc(adPlacements.slotId));
  const h = (id: number) => (<><input type="hidden" name="id" value={id} /><input type="hidden" name="locale" value={locale} /></>);
  return (
    <div className="space-y-10">
      <section>
        <h2 className="h-serif text-3xl">Рекламні місця</h2>
        <p className="mt-1 text-sm text-muted">Граничні розміри задають контейнер на сайті: банер будь-якого розміру вписується в нього й не ламає верстку. Завантажені банери конвертуються у WebP і стискаються до ліміту KB.</p>
        <div className="mt-4 space-y-2">
          {slots.map((s) => (
            <form key={s.id} action={adminSlot} className="card grid items-end gap-2 p-4 text-xs sm:grid-cols-8">
              {h(s.id)}
              <div className="sm:col-span-2"><p className="text-sm">{s.name}</p><p className="font-mono text-muted">{s.key}</p></div>
              <label className="text-muted">ПК ш<input name="desktopW" defaultValue={s.desktopW} className="input mt-1 py-1" /></label>
              <label className="text-muted">ПК в<input name="desktopH" defaultValue={s.desktopH} className="input mt-1 py-1" /></label>
              <label className="text-muted">моб ш<input name="mobileW" defaultValue={s.mobileW ?? ""} className="input mt-1 py-1" /></label>
              <label className="text-muted">моб в<input name="mobileH" defaultValue={s.mobileH ?? ""} className="input mt-1 py-1" /></label>
              <label className="text-muted">KB / €·день
                <span className="mt-1 flex gap-1"><input name="maxKb" defaultValue={s.maxKb} className="input py-1" /><input name="price" defaultValue={(s.pricePerDayCents / 100).toFixed(2)} className="input py-1" /></span>
              </label>
              <button className="btn-ghost btn-sm">Зберегти</button>
            </form>
          ))}
        </div>
      </section>

      <section>
        <h2 className="h-serif text-3xl">Розміщення</h2>
        <div className="card mt-4 overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead><tr className="text-left text-xs text-muted"><th className="px-4 py-3 font-normal">Місце</th><th className="font-normal">Тип</th><th className="font-normal">Назва</th><th className="font-normal">Покази / кліки</th><th className="font-normal">Період</th><th className="px-4 font-normal"></th></tr></thead>
            <tbody>
              {places.map((p) => (
                <tr key={p.id} className={`border-t border-line ${p.active ? "" : "opacity-50"}`}>
                  <td className="px-4 py-2 text-xs">{slots.find((s) => s.id === p.slotId)?.name}</td>
                  <td className="text-xs">{p.kind}{p.userId ? " · рекламодавець" : ""}</td>
                  <td>{p.title}</td>
                  <td className="text-xs">{p.impressions} / {p.clicks}</td>
                  <td className="text-xs text-muted">{p.startsAt?.toLocaleDateString("uk-UA") ?? "—"} → {p.endsAt?.toLocaleDateString("uk-UA") ?? "∞"}</td>
                  <td className="px-4">
                    <form action={adminPlacement} className="flex justify-end gap-1">{h(p.id)}
                      <button name="op" value="toggle" className="btn-ghost btn-sm">{p.active ? "Пауза" : "Увімкнути"}</button>
                      <button name="op" value="delete" className="btn-ghost btn-sm text-bad">✕</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="h-serif text-3xl">Додати Google Ads або власний банер</h2>
        <form action={adminPlacement} className="card mt-4 grid gap-3 p-6 md:grid-cols-3">
          <input type="hidden" name="op" value="create" /><input type="hidden" name="locale" value={locale} />
          <label className="label">Місце<select name="slotId" className="input mt-1">{slots.map((s) => <option key={s.id} value={s.id}>{s.name} · {s.desktopW}×{s.desktopH}</option>)}</select></label>
          <label className="label">Тип<select name="kind" className="input mt-1"><option value="google">Google Ads / AdSense</option><option value="house">Власна реклама (текст)</option></select></label>
          <label className="label">Назва<input name="title" required className="input mt-1" /></label>
          <label className="label">Посилання (для власної)<input name="linkUrl" className="input mt-1" placeholder="https://… або /uk/…" /></label>
          <label className="label">Вага ротації<input name="weight" type="number" min={1} defaultValue={1} className="input mt-1" /></label>
          <div className="grid grid-cols-2 gap-2">
            <label className="label">З<input name="startsAt" type="date" className="input mt-1" /></label>
            <label className="label">По<input name="endsAt" type="date" className="input mt-1" /></label>
          </div>
          <label className="label md:col-span-3">Код Google (вставляється як є)<textarea name="googleCode" rows={4} className="input mt-1 font-mono text-xs" placeholder='<ins class="adsbygoogle" …></ins>' /></label>
          <div><button className="btn-gold">Додати</button></div>
        </form>
      </section>
    </div>
  );
}
