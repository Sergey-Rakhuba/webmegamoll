import { parsePhoneNumberFromString } from 'libphonenumber-js';

/** Повертає номер у форматі E.164 (+37369123456) або null, якщо номер некоректний. */
export function normalizePhone(input: string): string | null {
  const parsed = parsePhoneNumberFromString((input ?? '').trim());
  if (!parsed || !parsed.isValid()) return null;
  return parsed.number;
}
