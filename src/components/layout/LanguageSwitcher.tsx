import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { LOCALES } from "../../content/types";
import { track } from "../../lib/analytics";
import { localePath, rememberLocale, splitPath } from "../../lib/locale";
import { useLocale } from "../../lib/locale-context";

/** EN | PL. Keeps the path, query string and hash; the current language is marked with aria-current. */
export function LanguageSwitcher({ tone = "light" }: { tone?: "light" | "dark" }) {
  const locale = useLocale();
  const { t } = useTranslation("common");
  const { pathname, search, hash } = useLocation();
  const { rest } = splitPath(pathname);
  const base = tone === "dark" ? "text-white/80 hover:text-white" : "text-slate hover:text-navy";
  return (
    <div role="group" aria-label={t("lang.label")} className="inline-flex items-center rounded-lg border border-current/20 p-0.5 text-sm font-semibold">
      {LOCALES.map((l) => {
        const active = l === locale;
        return (
          <a
            key={l}
            href={localePath(l, rest) + search + hash}
            hrefLang={l}
            lang={l}
            aria-current={active ? "true" : undefined}
            aria-label={`${l.toUpperCase()}, ${l === "pl" ? t("lang.pl") : t("lang.en")}`}
            onClick={() => { rememberLocale(l); if (!active) track("language_switch", { to: l }); }}
            className={`inline-flex min-h-[2.75rem] min-w-[2.75rem] items-center justify-center rounded-md px-2.5 uppercase tracking-wider no-underline transition-colors ${active ? (tone === "dark" ? "bg-white text-navy" : "bg-navy text-white") : base}`}
          >
            {l}
          </a>
        );
      })}
    </div>
  );
}
