import { cookies } from "next/headers";
import {
  defaultLocale,
  isLocale,
  LOCALE_COOKIE,
  type Locale,
} from "@/lib/i18n/config";
import { getDictionary, type Dictionary } from "@/lib/i18n/dictionaries";

export async function getRequestLocale(): Promise<Locale> {
  const jar = await cookies();
  const raw = jar.get(LOCALE_COOKIE)?.value;
  return isLocale(raw) ? raw : defaultLocale;
}

export async function getRequestDictionary(): Promise<{
  locale: Locale;
  dict: Dictionary;
}> {
  const locale = await getRequestLocale();
  return { locale, dict: getDictionary(locale) };
}

export { localeDate, localeNumber } from "@/lib/i18n/format";
