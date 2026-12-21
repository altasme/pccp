import { ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useLoaderData } from "react-router-dom";
import { NewsCard } from "../../components/cards/NewsCard";
import { PageHero } from "../../components/sections/PageHero";
import { ButtonLink } from "../../components/ui/Button";
import { Reveal } from "../../components/ui/Reveal";
import { TRADE_PAGES } from "../../content/pages/trade";
import { getRelatedNews } from "../../content/getContent";
import type { NewsSummary, TradeSlug } from "../../content/types";
import { LLink, useLocale } from "../../lib/locale-context";
import { Seo } from "../../lib/seo";

export function TradeIndex() {
  const { t } = useTranslation(["trade", "common", "seo"]);
  const locale = useLocale();
  return (
    <>
      <Seo locale={locale} title={t("seo:seo.trade.title")} description={t("seo:seo.trade.desc")} />
      <PageHero image="gallery/poland-pavilion" eyebrow={t("common:nav.trade")} title={t("title")} lede={t("lede")} crumbs={[{ label: t("common:nav.trade"), to: "trade-investment" }]} />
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

const TRADE_IMAGES: Record<TradeSlug, string> = {
  "poland-philippines-cooperation": "gallery/launch-address",
  "doing-business-in-the-philippines": "news/pccp-facilitated-polish-delegation-visits-batangas-city-to-explore-business-and-investment-opportunities/05",
  "doing-business-in-poland": "gallery/pavilion-opening",
  "investment-opportunities": "news/pccp-facilitated-polish-delegation-visits-batangas-city-to-explore-business-and-investment-opportunities/01",
  "networking-partnerships": "gallery/launch-toast",
};

export function tradeLoader(slug: TradeSlug) {
  return async (): Promise<NewsSummary[]> => getRelatedNews(slug);
}

export function TradePage({ slug }: { slug: TradeSlug }) {
  const related = useLoaderData() as NewsSummary[];
  const { t } = useTranslation(["trade", "common", "seo"]);
  const locale = useLocale();
  const title = t(`common:trade.${slug}`);
  const others = TRADE_PAGES.filter((p) => p.slug !== slug);
  return (
    <>
      <Seo locale={locale} title={title} description={t(`intro.${slug}`)} />
      <PageHero image={TRADE_IMAGES[slug]} eyebrow={t("common:nav.trade")} title={title} lede={t(`intro.${slug}`)} crumbs={[{ label: t("common:nav.trade"), to: "trade-investment" }, { label: title, to: `trade-investment/${slug}` }]} />
      {/* Opening statement: the case for this page, in the reader's terms */}
      <section className="section">
        <div className="container-x grid gap-10 lg:grid-cols-12 lg:gap-8">
          <Reveal className="lg:col-span-5">
            <h2 className="h2" style={{ fontSize: "clamp(2.1rem, 3.8vw, 3.4rem)" }}>{t(`page.${slug}.lead`)}</h2>
          </Reveal>
          <Reveal delay={120} className="space-y-6 text-lg leading-relaxed text-slate lg:col-span-6 lg:col-start-7">
            {[0, 1].map((i) => <p key={i}>{t(`page.${slug}.body.${i}`)}</p>)}
          </Reveal>
        </div>
      </section>

      {/* How the chamber can help: a numbered register of four published services */}
      <section className="section bg-warm">
        <div className="container-x">
          <Reveal><h2 className="h2" style={{ fontSize: "clamp(1.9rem, 3.2vw, 2.8rem)" }}>{t("how.title")}</h2></Reveal>
          <ol className="mt-12 grid border-t-2 border-navy md:grid-cols-2 md:gap-x-16">
            {[0, 1, 2, 3].map((i) => (
              <Reveal as="li" key={i} delay={i * 80} className="grid grid-cols-[3rem_1fr] gap-4 border-b border-navy/20 py-8">
                <span className="font-display text-lg font-bold tabular-nums text-red">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <h3 className="font-display text-2xl font-extrabold leading-tight tracking-[-0.02em] text-navy">{t(`page.${slug}.help.${i}.title`)}</h3>
                  <p className="mt-3 text-lg text-slate">{t(`page.${slug}.help.${i}.body`)}</p>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* Who it is for: three audiences on navy */}
      <section className="dark-surface relative isolate overflow-hidden bg-navy-deep py-[clamp(4.5rem,9vw,7.5rem)] text-white">
        <div aria-hidden className="grain grain-static" />
        <div className="container-x relative">
          <Reveal><h2 className="font-display text-[clamp(1.9rem,3.2vw,2.8rem)] font-extrabold tracking-[-0.03em] text-white">{t("for.title")}</h2></Reveal>
          <ul className="mt-12 grid gap-10 border-t border-white/25 pt-10 md:grid-cols-3 md:gap-12">
            {[0, 1, 2].map((i) => (
              <Reveal as="li" key={i} delay={i * 90}>
                <h3 className="font-display text-2xl font-extrabold tracking-[-0.02em] text-white">{t(`page.${slug}.who.${i}.title`)}</h3>
                <p className="mt-3 text-lg text-white/85">{t(`page.${slug}.who.${i}.body`)}</p>
              </Reveal>
            ))}
          </ul>
          <div className="mt-12"><ButtonLink to="membership" variant="red">{t("common:btn.exploreMembership")}</ButtonLink></div>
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
        <div className="container-x">
          <nav aria-label={t("common:nav.moreIn")}>
            <h2 className="text-base font-bold text-navy">{t("common:nav.moreIn")}</h2>
            <ul className="mt-4 grid border-t border-line sm:grid-cols-2 sm:gap-x-12 lg:grid-cols-4">
              {others.map((p) => <li key={p.slug}><LLink to={`trade-investment/${p.slug}`} className="flex min-h-[3.5rem] items-center justify-between gap-4 border-b border-line py-3 font-semibold text-navy no-underline hover:text-red">{t(`common:trade.${p.slug}`)}<span aria-hidden>&rarr;</span></LLink></li>)}
            </ul>
          </nav>
        </div>
      </section>
    </>
  );
}
