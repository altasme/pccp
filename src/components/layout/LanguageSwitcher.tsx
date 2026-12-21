import { useId } from "react";
import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { LOCALES, type Locale } from "../../content/types";
import { track } from "../../lib/analytics";
import { localePath, rememberLocale, splitPath } from "../../lib/locale";
import { useLocale } from "../../lib/locale-context";

/** Inline SVG flags (no emoji, so they render the same on every system). Drawn into a 3:2 box. */
function Flag({ code }: { code: Locale }) {
  const id = useId().replace(/:/g, "");
  if (code === "pl") {
    return (
      <svg viewBox="0 0 30 20" aria-hidden="true" focusable="false" className="block h-full w-full">
        <rect width="30" height="10" fill="#fff" />
        <rect y="10" width="30" height="10" fill="#DC143C" />
      </svg>
    );
  }
  // United Kingdom, for English.
  return (
    <svg viewBox="0 0 60 30" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false" className="block h-full w-full">
      <clipPath id={`${id}t`}><path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z" /></clipPath>
      <rect width="60" height="30" fill="#012169" />
      <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6" />
      <path d="M0,0 L60,30 M60,0 L0,30" clipPath={`url(#${id}t)`} stroke="#C8102E" strokeWidth="4" />
      <path d="M30,0 v30 M0,15 h60" stroke="#fff" strokeWidth="10" />
      <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" strokeWidth="6" />
    </svg>
  );
}

/** Flag buttons for EN and PL. Keeps the path, query string and hash; the current language is marked with aria-current. */
export function LanguageSwitcher({ tone = "light" }: { tone?: "light" | "dark" }) {
  const locale = useLocale();
  const { t } = useTranslation("common");
  const { pathname, search, hash } = useLocation();
  const { rest } = splitPath(pathname);
  const ring = tone === "dark" ? "ring-white" : "ring-navy";
  const edge = tone === "dark" ? "ring-white/40" : "ring-navy/30";
  return (
    <div role="group" aria-label={t("lang.label")} className="inline-flex items-center gap-0.5">
      {LOCALES.map((l) => {
        const active = l === locale;
        const name = l === "pl" ? t("lang.pl") : t("lang.en");
        return (
          <a
            key={l}
            href={localePath(l, rest) + search + hash}
            hrefLang={l}
            lang={l}
            title={name}
            aria-current={active ? "true" : undefined}
            onClick={() => { rememberLocale(l); if (!active) track("language_switch", { to: l }); }}
            className="group inline-flex min-h-[2.75rem] min-w-[2.75rem] items-center justify-center rounded-md no-underline"
          >
            <span className="sr-only">{name}</span>
            <span
              className={`block h-[1.125rem] w-[1.6875rem] overflow-hidden rounded-[3px] ring-1 transition duration-200 ${
                active ? `${ring} ring-2 ring-offset-2 ${tone === "dark" ? "ring-offset-navy-deep" : "ring-offset-white"}` : `${edge} opacity-75 saturate-[.6] group-hover:opacity-100 group-hover:saturate-100`
              }`}
            >
              <Flag code={l} />
            </span>
          </a>
        );
      })}
    </div>
  );
}
