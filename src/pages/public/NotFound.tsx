import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";
import LocaleLayout from "../../components/layout/LocaleLayout";
import { PageHero } from "../../components/sections/PageHero";
import { ButtonLink } from "../../components/ui/Button";
import type { Locale } from "../../content/types";
import { detectLocale, splitPath } from "../../lib/locale";
import { useLocale } from "../../lib/locale-context";
import { Seo } from "../../lib/seo";

/** Localized 404 body. The HTTP 404 status comes from the static host (Workers assets "404-page" handling). */
export function NotFoundPage() {
  const { t } = useTranslation(["common", "seo"]);
  const locale = useLocale();
  return (
    <>
      <Seo locale={locale} title={t("seo:seo.notFound.title")} description={t("seo:seo.notFound.desc")} path="404" noindex alternates={false} />
      <PageHero eyebrow="404" title={t("nf.title")} lede={t("nf.body")} />
      <section className="section">
        <div className="container-x flex flex-wrap gap-4">
          <ButtonLink to="" variant="primary">{t("nav.home")}</ButtonLink>
          <ButtonLink to="membership" variant="outline">{t("nav.membership")}</ButtonLink>
          <ButtonLink to="contact" variant="outline">{t("nav.contact")}</ButtonLink>
        </div>
      </section>
    </>
  );
}

/** Layout for unprefixed paths (/404 and unknown URLs): language from the path, else the visitor's stored preference. */
export function DetectedLayout() {
  const { pathname } = useLocation();
  const fromPath = splitPath(pathname).locale;
  const [locale, setLocale] = useState<Locale>(fromPath ?? "en");
  useEffect(() => { if (!fromPath) setLocale(detectLocale()); }, [fromPath]);
  return <LocaleLayout locale={locale} />;
}
