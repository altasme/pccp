import { ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useLoaderData } from "react-router-dom";
import { NewsCard } from "../../components/cards/NewsCard";
import { PageHero } from "../../components/sections/PageHero";
import { ButtonExternal, ButtonLink } from "../../components/ui/Button";
import { Placeholder } from "../../components/ui/Placeholder";
import { Reveal } from "../../components/ui/Reveal";
import { TRADE_PAGES } from "../../content/pages/trade";
import { getRelatedNews } from "../../content/getContent";
import type { NewsSummary, TradeSlug } from "../../content/types";
import { contactSubject, mailto } from "../../lib/cta";
import { LLink, useLocale } from "../../lib/locale-context";
import { Seo } from "../../lib/seo";

export function TradeIndex() {
  const { t } = useTranslation(["trade", "common", "seo"]);
  const locale = useLocale();
  return (
    <>
      <Seo locale={locale} title={t("seo:seo.trade.title")} description={t("seo:seo.trade.desc")} />
      <PageHero image="news/strengthening-polish-philippine-business-ties-pccp-delegation-visits-malolos-bulacan/06" eyebrow={t("common:nav.trade")} title={t("title")} lede={t("lede")} crumbs={[{ label: t("common:nav.trade"), to: "trade-investment" }]} />
      <section className="section">
        <div className="container-x">
          <ul className="border-t-2 border-navy">
            {TRADE_PAGES.map((p) => (
              <li key={p.slug} className="border-b border-navy/20">
                <LLink to={`trade-investment/${p.slug}`} className="group grid items-baseline gap-3 py-8 no-underline md:grid-cols-[1.1fr_1fr_auto] md:gap-12 md:py-10">
                  <h2 className="font-display text-[clamp(1.7rem,3vw,2.7rem)] font-extrabold leading-[1.08] tracking-[-0.03em] text-navy transition-transform duration-500 group-hover:translate-x-2">{t(`common:trade.${p.slug}`)}</h2>
                  <p className="max-w-lg text-lg text-slate">{t(`intro.${p.slug}`)}</p>
                  <ArrowRight aria-hidden size={26} className="hidden text-navy/50 transition-all duration-300 group-hover:translate-x-1 group-hover:text-red md:block" />
                </LLink>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}

export function tradeLoader(slug: TradeSlug) {
  return async (): Promise<NewsSummary[]> => getRelatedNews(slug);
}

export function TradePage({ slug }: { slug: TradeSlug }) {
  const related = useLoaderData() as NewsSummary[];
  const { t } = useTranslation(["trade", "common", "seo"]);
  const locale = useLocale();
  const title = t(`common:trade.${slug}`);
  const email = mailto(contactSubject(locale));
  const others = TRADE_PAGES.filter((p) => p.slug !== slug);
  return (
    <>
      <Seo locale={locale} title={title} description={t(`intro.${slug}`)} />
      <PageHero eyebrow={t("common:nav.trade")} title={title} lede={t(`intro.${slug}`)} crumbs={[{ label: t("common:nav.trade"), to: "trade-investment" }, { label: title, to: `trade-investment/${slug}` }]} />
      <section className="section">
        <div className="container-x max-w-4xl">
          <Placeholder id="PH-08"><p>{t("body.pending")}</p></Placeholder>
        </div>
      </section>
      <section className="section-tight bg-warm">
        <div className="container-x">
          <Reveal><h2 className="h2 !text-[clamp(1.6rem,3vw,2.4rem)]">{t("related.title")}</h2></Reveal>
          {related.length ? (
            <ul className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {related.slice(0, 3).map((n, i) => <Reveal as="li" key={n.slug} delay={i * 90}><NewsCard item={n} /></Reveal>)}
            </ul>
          ) : <p className="mt-6 text-slate">{t("related.empty")}</p>}
        </div>
      </section>
      <section className="section-tight">
        <div className="container-x grid gap-10 lg:grid-cols-[1fr_1fr]">
          <div>
            <h2 className="h3">{t("help.title")}</h2>
            <p className="mt-3 text-slate">{t("help.body")}</p>
            <div className="mt-6 flex flex-wrap gap-4">
              <ButtonLink to="contact" variant="primary">{t("common:btn.contactPccp")}</ButtonLink>
              {email && <ButtonExternal href={email} variant="outline">{t("common:btn.emailUs")}</ButtonExternal>}
            </div>
          </div>
          <nav aria-label={t("common:nav.moreIn")}>
            <h2 className="text-base font-bold text-navy">{t("common:nav.moreIn")}</h2>
            <ul className="mt-4 divide-y divide-line border-y border-line">
              {others.map((p) => <li key={p.slug}><LLink to={`trade-investment/${p.slug}`} className="flex min-h-[3rem] items-center justify-between py-3 font-semibold text-navy no-underline hover:text-red">{t(`common:trade.${p.slug}`)}<span aria-hidden>&rarr;</span></LLink></li>)}
            </ul>
          </nav>
        </div>
      </section>
    </>
  );
}
