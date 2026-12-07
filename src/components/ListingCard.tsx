import Link from "next/link";
import { photoUrl } from "@/lib/photo-url";
import { formatPrice, COUNTRIES } from "@/lib/config";
import { isHighlighted, isVip, type ListingCardData } from "@/lib/data";
import { getDict } from "@/lib/i18n";

export default function ListingCard({ l, locale, priority = false }: { l: ListingCardData; locale: string; priority?: boolean }) {
  const t = getDict(locale);
  const vip = isVip(l);
  const hl = isHighlighted(l);
  const flag = COUNTRIES.find((c) => c.code === l.country)?.flag ?? "";
  return (
    <Link
      href={`/${locale}/l/${l.id}`}
      className={`group card relative flex flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:border-gold/60 hover:shadow-[0_20px_50px_-20px_rgba(201,164,92,.35)] ${hl ? "ring-1 ring-gold/70 bg-gradient-to-b from-gold/10 to-transparent" : ""}`}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-ink-3">
        {l.photo ? (
          <img
            src={photoUrl(l.photo.base, "md")}
            srcSet={`${photoUrl(l.photo.base, "sm")} 400w, ${photoUrl(l.photo.base, "md")} 900w`}
            sizes="(max-width: 640px) 50vw, 300px"
            alt={l.title}
            loading={priority ? "eager" : "lazy"}
            className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-4xl text-line">◆</div>
        )}
        {vip && <span className="badge absolute left-2 top-2 bg-gold text-ink shadow">{t.listing.vip}</span>}
        {l.verified && (
          <span className="badge absolute right-2 top-2 border border-gold/50 bg-ink/80 text-gold-2" title={t.listing.verified}>✓ {t.listing.verified}</span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <p className="h-serif text-xl leading-tight text-gold-2">{formatPrice(l.price, l.currency, locale) || t.listing.negotiable}</p>
        <h3 className="line-clamp-2 text-sm text-ivory/90">{l.title}</h3>
        <p className="mt-auto pt-2 text-xs text-muted">{flag} {l.city}</p>
      </div>
    </Link>
  );
}
