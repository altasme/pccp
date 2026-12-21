import type { Locale } from "../content/types";
import { intlLocale } from "./locale";

// All dates are formatted in UTC so server prerender and browser hydration always agree.
export function formatDate(iso: string, locale: Locale, style: "long" | "medium" = "long"): string {
  const d = new Date(iso.length === 7 ? `${iso}-01T00:00:00Z` : `${iso}T00:00:00Z`);
  return new Intl.DateTimeFormat(intlLocale(locale), { dateStyle: style, timeZone: "UTC" }).format(d);
}

export function formatMonthYear(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(intlLocale(locale), { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
}

export function formatDayMonth(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(intlLocale(locale), { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
}

export const yearOf = (iso: string) => iso.slice(0, 4);

export function compareText(a: string, b: string, locale: Locale): number {
  return new Intl.Collator(intlLocale(locale)).compare(a, b);
}

/** Money is stored as integer centavos (or cents) and formatted only here. PHP 30,000 / 30 000 PHP. */
export function formatMoney(centavos: number, currency: string, locale: Locale): string {
  const n = new Intl.NumberFormat(locale === "pl" ? "pl-PL" : "en-PH", { maximumFractionDigits: 0, useGrouping: true }).format(centavos / 100);
  return locale === "pl" ? `${n.replace(/\s/g, "\u00a0")}\u00a0${currency}` : `${currency} ${n}`;
}
