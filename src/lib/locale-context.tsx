import { createContext, useContext } from "react";
import { Link, type LinkProps } from "react-router-dom";
import { localePath } from "./locale";
import type { Localized, Locale } from "../content/types";

export const LocaleContext = createContext<Locale>("en");
export const useLocale = () => useContext(LocaleContext);

/** Picks the visitor's language. Polish falls back to English when no Polish text exists. */
export function pickText(l: Localized | null | undefined, locale: Locale): string {
  if (!l) return "";
  return (locale === "pl" ? l.pl ?? l.en : l.en ?? l.pl) ?? "";
}
export function pickAny<T>(l: Localized<T> | null | undefined, locale: Locale): T | null {
  if (!l) return null;
  return (locale === "pl" ? l.pl ?? l.en : l.en ?? l.pl) ?? null;
}
/** True when a Polish visitor is looking at English because the Polish text is missing (PH-13). */
export const isFallback = (l: Localized<unknown> | null | undefined, locale: Locale) => locale === "pl" && !!l && l.pl == null;

type LLinkProps = Omit<LinkProps, "to"> & { to: string };
/** Router link that keeps the visitor in their language: to="about" becomes /en/about. */
export function LLink({ to, ...rest }: LLinkProps) {
  const locale = useLocale();
  return <Link to={localePath(locale, to)} {...rest} />;
}
