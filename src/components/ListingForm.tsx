"use client";
import { useActionState, useMemo, useState } from "react";
import { saveListing, type FormState } from "@/app/actions/account";
import type { Category, Listing, ListingPhoto } from "@/db/schema";
import type { Dict } from "@/lib/i18n";
import { photoUrl } from "@/lib/photo-url";
import { COUNTRIES, formatEur } from "@/lib/config";

type Props = {
  locale: string;
  cats: Category[];
  listing?: Listing | null;
  photos?: ListingPhoto[];
  defaultPhone: string;
  t: Pick<Dict, "form" | "listing" | "catalog">;
};

const trL = (v: { ro: string; ru: string; uk: string } | undefined, l: string) => (v ? (v as Record<string, string>)[l] ?? v.ro : "");

export default function ListingForm({ locale, cats, listing, photos = [], defaultPhone, t }: Props) {
  const [state, action, pending] = useActionState(saveListing, {} as FormState);
  const [catId, setCatId] = useState<number>(listing?.categoryId ?? 0);
  const [previews, setPreviews] = useState<string[]>([]);
  const cat = cats.find((c) => c.id === catId);
  const tops = useMemo(() => cats.filter((c) => !c.parentId), [cats]);
  const err = (k: string) => state.fieldErrors?.[k] && <p className="mt-1 text-xs text-bad">{t.form.required}</p>;
  const attrs = (listing?.attrs ?? {}) as Record<string, string | number | boolean>;

  return (
    <form action={action} className="grid gap-8 lg:grid-cols-[1fr_320px]">
      <input type="hidden" name="locale" value={locale} />
      {listing && <input type="hidden" name="id" value={listing.id} />}
      <div className="space-y-5">
        <div className="card space-y-4 p-6">
          <div>
            <label className="label">{t.form.category}</label>
            <select name="categoryId" required value={catId || ""} onChange={(e) => setCatId(Number(e.target.value))} className="input">
              <option value="">{t.form.chooseCategory}</option>
              {tops.map((top) => {
                const kids = cats.filter((c) => c.parentId === top.id);
                return kids.length ? (
                  <optgroup key={top.id} label={trL(top.name, locale)}>
                    {kids.map((k) => <option key={k.id} value={k.id}>{trL(k.name, locale)}</option>)}
                  </optgroup>
                ) : (
                  <option key={top.id} value={top.id}>{trL(top.name, locale)}</option>
                );
              })}
            </select>
            {err("categoryId")}
          </div>
          <div>
            <label className="label">{t.form.title}</label>
            <input name="title" required minLength={5} maxLength={140} defaultValue={listing?.title} className="input" />
            {err("title")}
          </div>
          <div>
            <label className="label">{t.form.description}</label>
            <textarea name="description" required minLength={20} rows={7} defaultValue={listing?.description} className="input" />
            {err("description")}
          </div>
        </div>

        {cat && cat.fields.length > 0 && (
          <div className="card grid gap-4 p-6 sm:grid-cols-2">
            <p className="eyebrow sm:col-span-2">{t.listing.details}</p>
            {cat.fields.map((f) => (
              <div key={f.key} className={f.type === "bool" ? "flex items-center gap-3 sm:col-span-2" : ""}>
                {f.type === "bool" ? (
                  <label className="flex items-center gap-3 text-sm">
                    <input type="checkbox" name={`a_${f.key}`} defaultChecked={!!attrs[f.key]} className="accent-[#c9a45c]" /> {trL(f.label, locale)}
                  </label>
                ) : (
                  <>
                    <label className="label">{trL(f.label, locale)}{f.unit ? `, ${f.unit}` : ""}{f.required ? " *" : ""}</label>
                    {f.type === "select" ? (
                      <select name={`a_${f.key}`} required={f.required} defaultValue={String(attrs[f.key] ?? "")} className="input">
                        <option value="">—</option>
                        {f.options?.map((o) => <option key={o.value} value={o.value}>{trL(o.label, locale)}</option>)}
                      </select>
                    ) : (
                      <input name={`a_${f.key}`} type={f.type === "number" ? "number" : "text"} required={f.required} defaultValue={String(attrs[f.key] ?? "")} className="input" />
                    )}
                    {err(`a_${f.key}`)}
                  </>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="card space-y-4 p-6">
          <label className="label">{t.form.photos}</label>
          {photos.length > 0 && (
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {photos.map((p) => (
                <label key={p.id} className="group relative aspect-square cursor-pointer overflow-hidden rounded-lg border border-line">
                  <img src={photoUrl(p.base, "sm")} alt="" className="h-full w-full object-cover" />
                  <input type="checkbox" name="removePhoto" value={p.id} className="peer absolute left-1 top-1 accent-[#c4505c]" />
                  <span className="absolute inset-0 hidden items-center justify-center bg-bad/60 text-2xl peer-checked:flex">✕</span>
                </label>
              ))}
            </div>
          )}
          <input
            type="file" name="photos" multiple accept="image/jpeg,image/png,image/webp,image/heic,image/avif"
            onChange={(e) => setPreviews(Array.from(e.target.files ?? []).slice(0, 20).map((f) => URL.createObjectURL(f)))}
            className="block w-full text-sm text-muted file:mr-4 file:rounded-full file:border-0 file:bg-gold file:px-4 file:py-2 file:text-ink"
          />
          {previews.length > 0 && (
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {previews.map((src) => <img key={src} src={src} alt="" className="aspect-square rounded-lg object-cover" />)}
            </div>
          )}
        </div>
      </div>

      <div className="space-y-5">
        <div className="card space-y-4 p-6">
          <div className="grid grid-cols-[1fr_100px] gap-2">
            <div><label className="label">{t.form.price}</label><input name="price" type="number" min={0} defaultValue={listing?.price ?? ""} className="input" /></div>
            <div>
              <label className="label">{t.form.currency}</label>
              <select name="currency" defaultValue={listing?.currency ?? "EUR"} className="input">
                <option>EUR</option><option>MDL</option><option>UAH</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label">{t.form.condition}</label>
            <select name="condition" defaultValue={listing?.condition ?? ""} className="input">
              <option value="">—</option><option value="new">{t.listing.condition.new}</option><option value="used">{t.listing.condition.used}</option>
            </select>
          </div>
          <div>
            <label className="label">{t.form.country}</label>
            <select name="country" defaultValue={listing?.country ?? "MD"} className="input">
              {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.flag} {c.code}</option>)}
            </select>
          </div>
          <div><label className="label">{t.form.city}</label><input name="city" required defaultValue={listing?.city} className="input" />{err("city")}</div>
          <div><label className="label">{t.form.contactPhone}</label><input name="contactPhone" required defaultValue={listing?.contactPhone ?? defaultPhone} className="input" />{err("contactPhone")}</div>
          <div><label className="label">{t.form.social}</label><textarea name="social" rows={3} placeholder="https://instagram.com/…" defaultValue={listing?.socialLinks.join("\n")} className="input" /></div>
        </div>
        {cat && (
          <div className="card p-6">
            <p className="text-xs text-muted">{t.form.placementPrice}</p>
            <p className="h-serif gold-text text-4xl">{formatEur(cat.placementPriceCents)}</p>
          </div>
        )}
        {state.error && <p className="text-sm text-bad">{state.error}</p>}
        {state.fieldErrors && <p className="text-sm text-bad">⚠ {Object.keys(state.fieldErrors).length} × {t.form.required}</p>}
        <button disabled={pending} className="btn-gold w-full">{pending ? "…" : listing ? t.form.saveEdit : t.form.save}</button>
      </div>
    </form>
  );
}
