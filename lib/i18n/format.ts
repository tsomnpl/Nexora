import type { Locale } from "@/lib/i18n/config";

export function localeDate(
  value: Date | string | number,
  locale: Locale,
  options?: Intl.DateTimeFormatOptions,
): string {
  const d = value instanceof Date ? value : new Date(value);
  const tag = locale === "en" ? "en-GB" : "fr-FR";
  return d.toLocaleDateString(tag, {
    timeZone: "Africa/Lome",
    ...options,
  });
}

export function localeNumber(
  value: number,
  locale: Locale,
  options?: Intl.NumberFormatOptions,
): string {
  const tag = locale === "en" ? "en-GB" : "fr-FR";
  return new Intl.NumberFormat(tag, options).format(value);
}
