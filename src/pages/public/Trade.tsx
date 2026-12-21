import { useTranslation } from "react-i18next";
import { useLoaderData } from "react-router-dom";
import { NewsCard } from "../../components/cards/NewsCard";
import { PageHero } from "../../components/sections/PageHero";
import { ButtonExternal, ButtonLink } from "../../components/ui/Button";
import { Placeholder } from "../../components/ui/Placeholder";
import { Img } from "../../components/ui/Img";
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
          <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {TRADE_PAGES.map((p, i) => {
              return (
                <Reveal as="li" key={p.slug} delay={(i % 3) * 90}>
                  <LLink to={`trade-investment/${p.slug}`} className="plate group flex h-full flex-col p-8 no-underline transition-shadow hover:shadow-[0_18px_40px_-24px_rgba(11,29,48,0.35)]">
                    <h2 className="h3">{t(`common:trade.${p.slug}`)}</h2>
                    <p className="mt-4 flex-1 text-slate">{t(`intro.${p.slug}`)}</p>
                    <span className="link-arrow mt-9 self-start">{t("common:btn.learnMore")}</span>
                  </LLink>
                </Reveal>
              );
            })}
            <Reveal as="li" className="hidden md:block"><div className="zoom h-full min-h-[16rem]"><Img k="news/strengthening-polish-philippine-business-ties-pccp-delegation-visits-malolos-bulacan/03" alt="" sizes="(min-width: 1024px) 33vw, 50vw" className="h-full w-full object-cover" /></div></Reveal>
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
