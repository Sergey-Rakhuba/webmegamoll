import { pickAd } from "@/lib/ads";
import { getDict } from "@/lib/i18n";

/**
 * Рекламне місце з фіксованими граничними розмірами.
 * Контейнер має max-width і aspect-ratio слота, тому банер будь-якого розміру
 * не ламає адаптивну верстку: зображення вписується через object-contain.
 */
export default async function AdSlot({ slotKey, locale, className = "" }: { slotKey: string; locale: string; className?: string }) {
  const res = await pickAd(slotKey);
  if (!res) return null;
  const { slot, ad } = res;
  const t = getDict(locale);
  const desk = { maxWidth: slot.desktopW, aspectRatio: `${slot.desktopW} / ${slot.desktopH}` };
  const mob = slot.mobileW && slot.mobileH ? { maxWidth: slot.mobileW, aspectRatio: `${slot.mobileW} / ${slot.mobileH}` } : desk;

  const frame = (style: React.CSSProperties, extra: string, body: React.ReactNode) => (
    <div className={`relative mx-auto w-full overflow-hidden rounded-xl border border-line/70 bg-ink-2/60 ${extra}`} style={style} data-slot={slot.key}>
      <span className="absolute right-2 top-1.5 z-10 rounded bg-ink/70 px-1.5 py-0.5 text-[10px] uppercase tracking-widest text-muted">{t.ads.label}</span>
      {body}
    </div>
  );

  let body: React.ReactNode;
  if (!ad) {
    body = (
      <a href={`/${locale}/account/ads`} className="flex h-full w-full flex-col items-center justify-center gap-1 text-center text-xs text-muted hover:text-gold-2">
        <span className="h-serif text-lg text-gold">{slot.name}</span>
        <span>{slot.desktopW}×{slot.desktopH}</span>
      </a>
    );
  } else if (ad.kind === "google" && !ad.googleCode?.replace(/<!--[\s\S]*?-->/g, "").trim()) {
    // Код Google ще не вставлено — показуємо резервне місце
    body = (
      <div className="flex h-full w-full items-center justify-center gap-2 text-xs text-muted">
        <span className="font-semibold text-ivory/70">Google Ads</span> · {slot.desktopW}×{slot.desktopH}
      </div>
    );
  } else if (ad.kind === "google" && ad.googleCode) {
    // Код Google Ads вставляє адмін вручну; скрипти підключаються на продакшені через next/script.
    body = <div className="h-full w-full" dangerouslySetInnerHTML={{ __html: ad.googleCode }} />;
  } else if (!ad.imagePath) {
    // Власна (house) реклама без картинки — стилізований HTML-банер.
    body = (
      <a href={`/api/ad/${ad.id}`} className="group flex h-full w-full items-center justify-center gap-4 bg-gradient-to-r from-felt/60 via-ink-2 to-claret/40 px-4 text-center">
        <span className="hidden text-3xl text-gold sm:inline">◆</span>
        <span className="h-serif gold-text text-xl leading-tight sm:text-3xl">{ad.title}</span>
        <span className="btn-gold btn-sm hidden whitespace-nowrap sm:inline-flex">→</span>
      </a>
    );
  } else {
    body = (
      <a href={`/api/ad/${ad.id}`} target="_blank" rel="sponsored noopener" className="block h-full w-full">
        <picture>
          {ad.mobileImagePath && <source media="(max-width: 767px)" srcSet={ad.mobileImagePath} />}
          <img src={ad.imagePath} alt={ad.title ?? slot.name} className="h-full w-full object-contain" loading="lazy" />
        </picture>
      </a>
    );
  }

  return (
    <div className={className}>
      {frame(mob, "md:hidden", body)}
      {frame(desk, "hidden md:block", body)}
    </div>
  );
}
