import { useTranslation } from "react-i18next";
import { useLoaderData } from "react-router-dom";
import { PageHero } from "../../components/sections/PageHero";
import { TranslationNotice } from "../../components/ui/TranslationNotice";
import { getPrivacy } from "../../content/getContent";
import type { PolicySection } from "../../content/pages/privacy";
import type { Localized } from "../../content/types";
import { isFallback, pickAny, useLocale } from "../../lib/locale-context";
import { Seo } from "../../lib/seo";

type Data = { sections: Localized<PolicySection[]>; version: string };
export async function loader(): Promise<Data> { return getPrivacy(); }

export function Privacy() {
  const d = useLoaderData() as Data;
  const { t } = useTranslation(["common", "seo"]);
  const locale = useLocale();
  const sections = pickAny(d.sections, locale) ?? [];
  return (
    <>
      <Seo locale={locale} title={t("seo:seo.privacy.title")} description={t("seo:seo.privacy.desc")} />
      <PageHero title={t("seo:seo.privacy.title")} crumbs={[{ label: t("footer.privacy"), to: "privacy" }]} />
      <section className="section">
        <div className="container-x max-w-3xl">
          <div role="note" data-ph="PH-12" className="mb-8 rounded-lg border-2 border-dashed border-red bg-red/5 p-5 font-semibold text-navy">{t("notice.draftPolicy")}</div>
          <TranslationNotice show={isFallback(d.sections, locale)} />
          <div lang={isFallback(d.sections, locale) ? "en" : undefined}>
            {sections.map((s, i) => (
              <section key={s.id} className="mb-10" aria-labelledby={`p-${s.id}`}>
                <h2 id={`p-${s.id}`} className="h3"><span className="mr-3 text-red">{i + 1}.</span>{s.heading}</h2>
                <div className="prose-pccp mt-2 text-navy/90">
                  {s.paragraphs.map((p) => <p key={p}>{p}</p>)}
                  {s.list && <ul>{s.list.map((l) => <li key={l}>{l}</li>)}</ul>}
                </div>
              </section>
            ))}
          </div>
          <p className="mt-10 text-sm text-slate">{d.version}</p>
        </div>
      </section>
    </>
  );
}
