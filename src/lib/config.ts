/** Бізнес-налаштування етапу 1. Ціни в євроцентах; змінюються тут (пізніше — з адмінки). */
export const LOCALES = ["ro", "ru", "uk"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "ro";

export const COUNTRIES = [
  { code: "MD", flag: "🇲🇩" },
  { code: "UA", flag: "🇺🇦" },
  { code: "RO", flag: "🇷🇴" },
  { code: "PL", flag: "🇵🇱" },
  { code: "DE", flag: "🇩🇪" },
  { code: "IT", flag: "🇮🇹" },
] as const;

export const LISTING_DAYS = 30;
export const MAX_PHOTOS = 20;

export const PROMOTIONS = {
  bump: { priceCents: 75, days: 0 },
  highlight: { priceCents: 150, days: 7 },
  vip: { priceCents: 900, days: 7 },
  chat: { priceCents: 150, days: 30 },
  bundle: { priceCents: 1200, days: 7 }, // підняття + колір + VIP
} as const;
export type PromotionKey = keyof typeof PROMOTIONS;

export const TOPUP_PRESETS_CENTS = [500, 1000, 2500, 5000];

export const CONSENT_VERSIONS = { terms: "2026-12-07", personal_data: "2026-12-07" } as const;

export function formatEur(cents: number) {
  return new Intl.NumberFormat("ro-MD", { style: "currency", currency: "EUR" }).format(cents / 100);
}

export function formatPrice(price: number | null, currency: string, locale: string) {
  if (price == null) return null;
  const loc = locale === "uk" ? "uk-UA" : locale === "ru" ? "ru-RU" : "ro-MD";
  return new Intl.NumberFormat(loc, { style: "currency", currency, maximumFractionDigits: 0 }).format(price);
}

/** Дата ще в майбутньому (для статусів VIP, термінів реклами тощо). */
export function isFuture(d: Date | null | undefined) {
  return !!d && d.getTime() > Date.now();
}
