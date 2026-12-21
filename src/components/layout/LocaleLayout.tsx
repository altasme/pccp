import { useEffect, useRef } from "react";
import { I18nextProvider, useTranslation } from "react-i18next";
import { Outlet, ScrollRestoration, useLoaderData, useLocation } from "react-router-dom";
import { Head } from "vite-react-ssg";
import { ANALYTICS } from "../../content/site";
import type { Locale } from "../../content/types";
import { getI18n } from "../../i18n";
import { LocaleContext } from "../../lib/locale-context";
import { rememberLocale } from "../../lib/locale";
import { Footer } from "./Footer";
import { Header } from "./Header";

export type LayoutData = { hasHistory: boolean; hasLeadership: boolean };

function Shell({ locale }: { locale: Locale }) {
  const { t } = useTranslation("common");
  const flags = useLoaderData() as LayoutData;
  const main = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  const first = useRef(true);

  useEffect(() => { rememberLocale(locale); }, [locale]);
  // After client-side navigation, move focus to the main region so screen readers announce the new page.
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    main.current?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <>
      <Head>
        {ANALYTICS.cloudflareBeaconToken && (
          <script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon={JSON.stringify({ token: ANALYTICS.cloudflareBeaconToken })} />
        )}
      </Head>
      <a href="#main" className="skip-link">{t("skip")}</a>
      <Header flags={flags} />
      <main id="main" ref={main} tabIndex={-1} className="outline-none">
        <Outlet />
      </main>
      <Footer flags={flags} />
      <ScrollRestoration />
    </>
  );
}

export default function LocaleLayout({ locale }: { locale: Locale }) {
  return (
    <LocaleContext.Provider value={locale}>
      <I18nextProvider i18n={getI18n(locale)}>
        <Shell locale={locale} />
      </I18nextProvider>
    </LocaleContext.Provider>
  );
}
