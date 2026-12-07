import ro from "./ro";
import ru from "./ru";
import uk from "./uk";
import type { Dict } from "./uk";
import { LOCALES, DEFAULT_LOCALE, type Locale } from "../config";
import type { Localized } from "@/db/schema";

const dicts: Record<Locale, Dict> = { ro, ru, uk };

export function isLocale(v: string): v is Locale {
  return (LOCALES as readonly string[]).includes(v);
}
export function getDict(locale: string): Dict {
  return dicts[isLocale(locale) ? locale : DEFAULT_LOCALE];
}
/** Текст із JSON-поля {ro, ru, uk}. */
export function tr(value: Localized | null | undefined, locale: string): string {
  if (!value) return "";
  return (value as Record<string, string>)[locale] ?? value.ro;
}
export type { Dict };
