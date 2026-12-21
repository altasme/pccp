import { DEFAULT_LOCALE } from "../content/site";
import { LOCALES, type Locale } from "../content/types";

export const isLocale = (v: unknown): v is Locale => typeof v === "string" && (LOCALES as string[]).includes(v);

/** Builds "/en/about/" from ("en", "about"). Accepts "?query" and "#hash" suffixes. Pass "" for the locale home. */
export function localePath(locale: Locale, path = ""): string {
  const m = path.match(/^([^?#]*)(\?[^#]*)?(#.*)?$/);
  const clean = (m?.[1] ?? "").replace(/^\/+|\/+$/g, "");
  const base = clean ? `/${locale}/${clean}/` : `/${locale}/`;
  return `${base}${m?.[2] ?? ""}${m?.[3] ?? ""}`;
}

/** In-app router target. vite-react-ssg keys its static loader data without a trailing slash, so client-side links must omit it
 *  or every loader returns null. Prerendered URLs, canonicals and the sitemap keep the slash (see localePath). */
export function routePath(locale: Locale, path = ""): string {
  return localePath(locale, path).replace(/\/(?=$|[?#])/, "");
}

/** Splits "/pl/news/x" into its locale and the rest. Returns null locale for unprefixed paths. */
export function splitPath(pathname: string): { locale: Locale | null; rest: string } {
  const m = pathname.match(/^\/(en|pl)(\/.*)?$/);
  if (!m) return { locale: null, rest: pathname.replace(/^\/+/, "") };
  return { locale: m[1] as Locale, rest: (m[2] ?? "").replace(/^\/+|\/+$/g, "") };
}

export function otherLocale(l: Locale): Locale {
  return l === "en" ? "pl" : "en";
}

export const PREFERENCE_KEY = "pccp-locale";

export function rememberLocale(l: Locale) {
  try {
    localStorage.setItem(PREFERENCE_KEY, l);
    // First-party functional cookie (disclosed in the Privacy Policy). No consent banner is needed for it.
    document.cookie = `${PREFERENCE_KEY}=${l}; Max-Age=31536000; Path=/; SameSite=Lax`;
  } catch {
    /* storage can be blocked: the preference is then simply not remembered */
  }
}

export function detectLocale(): Locale {
  try {
    const stored = localStorage.getItem(PREFERENCE_KEY);
    if (isLocale(stored)) return stored;
  } catch {
    /* ignore */
  }
  const prefs = typeof navigator !== "undefined" ? navigator.languages ?? [navigator.language] : [];
  for (const p of prefs) {
    const base = p?.toLowerCase().split("-")[0];
    if (base === "pl") return "pl";
    if (base === "en") return "en";
  }
  return DEFAULT_LOCALE;
}

export const intlLocale = (l: Locale) => (l === "pl" ? "pl-PL" : "en-PH");
