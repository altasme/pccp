import { useTranslation } from "react-i18next";
import { ArrowUpRight } from "lucide-react";
import { useLoaderData } from "react-router-dom";
import { LeaderCard } from "../../components/cards/LeaderCard";
import { HeroSlideshow } from "../../components/sections/HeroSlideshow";
import { Logo } from "../../components/layout/Logo";
import { RiseWords } from "../../components/ui/RiseWords";
import { ButtonExternal, ButtonLink } from "../../components/ui/Button";
import { Img } from "../../components/ui/Img";
import { Reveal } from "../../components/ui/Reveal";
import { getAbout, getLeadership, getMembership, getNewsList } from "../../content/getContent";
import { CONTACT, HERO_SLIDES, ORG } from "../../content/site";
import type { Locale, Localized, Leader, MembershipCategory, NewsSummary } from "../../content/types";
import { contactSubject, mailto } from "../../lib/cta";
import { formatDate } from "../../lib/format";
import { LLink, isFallback, pickText, useLocale } from "../../lib/locale-context";
import { abs, Seo } from "../../lib/seo";
import { track } from "../../lib/analytics";

type Data = {
  overview: Localized<string[]>;
  news: NewsSummary[]; leaders: Leader[]; categories: MembershipCategory[]; benefits: Localized[];
};

export async function loader(): Promise<Data> {
  const [about, news, leaders, membership] = await Promise.all([getAbout(), getNewsList(), getLeadership(), getMembership()]);
  return { overview: about.overview, news: news.slice(0, 3), leaders, categories: membership.categories, benefits: membership.benefits };
}

const DOES = [0, 1, 2, 3, 4, 5] as const;
const HERO_LINKS = [
  { to: "membership", key: "common:nav.membership" },
  { to: "trade-investment", key: "common:nav.trade" },
  { to: "events", key: "common:nav.events" },
  { to: "news", key: "common:nav.news" },
] as const;

function jsonLd(locale: Locale) {
  const org: Record<string, unknown> = {
    "@context": "https://schema.org", "@type": "Organization", name: ORG.name, alternateName: ORG.shortName, url: abs("/"),
    logo: abs("/brand/pccp-logo.png"),
  };
  if (CONTACT.email) org.email = CONTACT.email;
  if (CONTACT.address) org.address = { "@type": "PostalAddress", streetAddress: "Bldg. 1, One Fort Santiago, Sta. Clara Street", addressLocality: "Intramuros, Manila", postalCode: "1002", addressCountry: "PH" };
  if (CONTACT.email) org.contactPoint = { "@type": "ContactPoint", contactType: "general enquiries", email: CONTACT.email };
  if (CONTACT.socials.length) org.sameAs = CONTACT.socials.map((s) => s.url);
  const site = { "@context": "https://schema.org", "@type": "WebSite", name: ORG.name, url: abs("/"), inLanguage: locale === "pl" ? "pl-PL" : "en-PH" };
  return [org, site];
}

export function Component() {
  const data = useLoaderData() as Data;
  const { t } = useTranslation(["home", "common", "news", "about", "membership"]);
  const locale = useLocale();
  const email = mailto(contactSubject(locale));
  return (
    <>
      <HomeSeo locale={locale} />

      <div aria-hidden className="intro-curtain"><Logo height={72} plate /></div>

      {/* 1. Hero: footage with film grain, a kinetic headline, a route line between the two capitals, quick links. */}
      <section className="dark-surface relative isolate flex min-h-[min(54rem,calc(100svh-4.5rem))] flex-col overflow-hidden bg-navy-deep text-white">
        <HeroSlideshow slides={HERO_SLIDES} interval={4000} />
        <div aria-hidden className="absolute inset-0 bg-navy-deep/40" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-navy-deep/95 via-navy-deep/70 to-navy-deep/15" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-navy-deep/90 to-transparent" />
        <div aria-hidden className="grain hero-grain" />
        <div className="container-x relative flex w-full flex-1 items-end pb-8 pt-20 sm:pb-10 lg:pb-12">
          <div className="hero-in max-w-5xl">
            <h1 className="display hero-text text-white" style={{ fontSize: "clamp(2.4rem, 4.9vw, 4.5rem)" }}><RiseWords text={t("hero.title")} /></h1>
            <p className="lede hero-text mt-6 max-w-[36rem] !text-white">{t("hero.body")}</p>
            <div className="mt-9 flex flex-wrap gap-4">
              <ButtonLink to="membership" variant="red">{t("common:btn.exploreMembership")}</ButtonLink>
              <ButtonLink to="about" variant="ghost-light">{t("common:btn.discoverPccp")}</ButtonLink>
            </div>
          </div>
        </div>
        <nav aria-label={t("common:footer.explore")} className="relative border-t border-white/20 bg-navy-deep/80">
          <ul className="container-x grid grid-cols-2 sm:grid-cols-4">
            {HERO_LINKS.map((l, i) => (
              <li key={l.to} className={`border-white/15 ${i > 0 ? "sm:border-l" : ""} ${i % 2 === 1 ? "border-l" : ""} ${i > 1 ? "border-t sm:border-t-0" : ""}`}>
                <LLink to={l.to} className={`group flex min-h-[4.5rem] items-center justify-between gap-3 py-5 pr-4 text-base font-semibold text-white no-underline transition-colors hover:bg-white/[0.06] ${i % 2 === 1 ? "pl-5" : "pl-0"} ${i > 0 ? "sm:pl-7" : "sm:pl-0"}`}>
                  <span>{t(l.key)}</span>
                  <ArrowUpRight size={18} aria-hidden className="flex-none text-white/70 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white" />
                </LLink>
              </li>
            ))}
          </ul>
        </nav>
      </section>

      {/* 2. Introduction: one real launch photograph, a direct statement and a short register of verified facts */}
      <section className="section overflow-hidden">
        <div className="container-x grid gap-12 lg:grid-cols-12 lg:gap-x-8 lg:gap-y-16">
          <Reveal className="lg:col-span-6">
            <figure>
              <div className="zoom overflow-hidden"><Img k="news/launch-hero" alt={t("intro.imageAlt")} sizes="(min-width: 1024px) 58vw, 100vw" className="aspect-[3/2] w-full object-cover lg:aspect-[4/3]" /></div>
              <figcaption className="mt-3 text-sm text-slate">{t("intro.caption")}</figcaption>
            </figure>
          </Reveal>
          <Reveal delay={120} className="lg:col-span-5 lg:col-start-8 lg:self-center">
            <h2 className="h2" style={{ fontSize: "clamp(2.3rem, 4vw, 3.6rem)" }}>{t("intro.title")}</h2>
            <p className="mt-6 text-lg leading-relaxed text-slate">{t("intro.body")}</p>
            <div className="mt-9"><ButtonLink to="about" variant="outline">{t("intro.cta")}</ButtonLink></div>
          </Reveal>
          <Reveal delay={160} className="lg:col-span-12">
            <dl className="grid border-t-2 border-navy md:grid-cols-3">
              {(["launched", "support", "base"] as const).map((f) => (
                <div key={f} className="border-b border-navy/15 py-5 md:border-b-0 md:py-7 md:pr-10">
                  <dt className="text-sm font-semibold text-slate">{t(`intro.facts.${f}`)}</dt>
                  <dd className="mt-2 font-display text-xl font-bold leading-snug tracking-tight text-navy">{t(`intro.facts.${f}Value`)}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>
      </section>

      {/* 4. What PCCP does: a large typographic index of the six areas of work */}
      <section className="section bg-warm">
        <div className="container-x">
          <Reveal className="max-w-3xl">
            <h2 className="h2" style={{ fontSize: "clamp(2.4rem, 4.6vw, 4.2rem)" }}>{t("does.title")}</h2>
            <p className="mt-6 max-w-2xl text-xl leading-relaxed text-slate">{t("does.note")}</p>
          </Reveal>
          <ul className="mt-14 border-t-2 border-navy">
            {DOES.map((i) => (
              <Reveal as="li" key={i} className="group grid gap-3 border-b border-navy/20 py-8 transition-colors hover:bg-white md:grid-cols-[1.1fr_1fr] md:items-baseline md:gap-14 md:px-4 md:py-10 md:-mx-4">
                <h3 className="font-display text-[clamp(1.8rem,3.4vw,3.1rem)] font-extrabold leading-[1.05] tracking-[-0.03em] text-navy transition-transform duration-500 group-hover:translate-x-2">{t(`does.items.${i}.title`)}</h3>
                <p className="max-w-lg text-lg text-slate">{t(`does.items.${i}.body`)}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* 6. Leadership: three portraits on one ground and one framing, set as a row of equals */}
      {data.leaders.length > 0 && (
        <section className="section">
          <div className="container-x">
            <div className="grid gap-8 border-b border-navy/15 pb-10 lg:grid-cols-12 lg:items-end lg:gap-8">
              <Reveal className="lg:col-span-6">
                <h2 className="h2" style={{ fontSize: "clamp(2.3rem, 4.2vw, 3.8rem)" }}>{t("leadership.title")}</h2>
              </Reveal>
              <Reveal delay={100} className="lg:col-span-5 lg:col-start-8">
                <p className="text-lg leading-relaxed text-slate">{t("leadership.lede")}</p>
                <div className="mt-6"><LLink to="about/leadership" className="link-arrow">{t("leadership.cta")}</LLink></div>
              </Reveal>
            </div>
            <ul className="mt-12 grid grid-cols-3 gap-3 sm:gap-6 md:gap-8 [&>li]:min-w-0">
              {data.leaders.map((l, i) => (
                <Reveal as="li" key={l.id} delay={i * 110}><LeaderCard leader={l} size="sm" /></Reveal>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* 8. Membership: a navy panel with a real PCCP photograph, the published benefits and the two actions */}
      <section className="dark-surface relative isolate overflow-hidden bg-navy-deep text-white">
        <div className="grid lg:grid-cols-2">
          <div className="relative min-h-[22rem] overflow-hidden lg:min-h-full">
            <Img k="news/celebrating-the-launch-of-the-polish-chamber-of-commerce-in-the-philippines-pccp/03" alt={t("membership.imageAlt")} sizes="(min-width: 1024px) 50vw, 100vw" className="hero-zoom absolute inset-0 h-full w-full object-cover object-[60%_40%]" />
            <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-navy-deep/50 to-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-navy-deep/30" />
          </div>
          <div className="px-[clamp(1.5rem,5vw,6rem)] py-[clamp(4rem,8vw,7.5rem)]">
            <Reveal>
              <h2 className="display text-white" style={{ fontSize: "clamp(2.3rem, 4.2vw, 3.8rem)" }}>{t("membership.title")}</h2>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/90">{t("membership.lede")}</p>
            </Reveal>
            <ul className="mt-9 max-w-xl border-t border-white/25">
              {data.benefits.map((b, i) => (
                <Reveal as="li" key={i} delay={i * 80} className="grid grid-cols-[2.5rem_1fr] gap-3 border-b border-white/15 py-4">
                  <span className="font-display text-sm font-bold tabular-nums text-white/60">{String(i + 1).padStart(2, "0")}</span>
                  <span className="text-[1.05rem] leading-snug text-white">{pickText(b, locale)}</span>
                </Reveal>
              ))}
            </ul>
            <div className="mt-10 flex flex-wrap gap-4">
              <ButtonLink to="membership/apply" variant="red" onClick={() => track("membership_apply_click", { channel: "home" })}>{t("common:btn.applyMembership")}</ButtonLink>
              <ButtonLink to="membership" variant="ghost-light">{t("common:btn.exploreMembership")}</ButtonLink>
            </div>
          </div>
        </div>
      </section>

      {/* 9. Latest from the chamber: three photo-led stories */}
      <section className="section">
        <div className="container-x">
          <Reveal className="flex flex-wrap items-end justify-between gap-6 border-b border-navy/15 pb-8">
            <h2 className="h2" style={{ fontSize: "clamp(2.1rem, 3.6vw, 3.2rem)" }}>{t("news.title")}</h2>
            <div className="flex flex-wrap gap-x-7 gap-y-2"><LLink to="news" className="link-arrow">{t("common:btn.viewAll")}</LLink><LLink to="events" className="link-arrow">{t("events.cta")}</LLink></div>
          </Reveal>
          <ul className="mt-12 grid gap-x-8 gap-y-12 md:grid-cols-3">
            {data.news.map((n, i) => (
              <Reveal as="li" key={n.slug} delay={i * 90}>
                <LLink to={`news/${n.slug}`} lang={isFallback(n.title, locale) ? "en" : undefined} className="group block no-underline">
                  <div className="overflow-hidden">
                    <Img k={n.cover.key} alt={pickText(n.cover.alt, locale)} sizes="(min-width: 768px) 30vw, 100vw" className="aspect-[16/10] w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
                  </div>
                  <time dateTime={n.date} className="mt-5 block text-sm font-semibold text-slate">{formatDate(n.date, locale)}</time>
                  <h3 className="mt-2 font-display text-xl font-bold leading-snug tracking-tight text-navy group-hover:underline">{pickText(n.title, locale)}</h3>
                </LLink>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* 10. Closing: brand red, a large invitation and a photograph */}
      <section className="dark-surface relative isolate overflow-hidden bg-red py-[clamp(5rem,11vw,9.5rem)] text-white">
        <div aria-hidden className="grain grain-static" />
        <div className="container-x relative grid items-center gap-12 lg:grid-cols-[1.3fr_1fr] lg:gap-20">
          <Reveal>
            <h2 className="display text-white" style={{ fontSize: "clamp(2.4rem, 5.2vw, 4.8rem)" }}>{t("cta.title")}</h2>
            <p className="mt-6 max-w-xl text-lg text-white/95">{t("cta.body")}</p>
            <div className="mt-9 flex flex-wrap gap-4">
              <ButtonLink to="contact" variant="light">{t("common:btn.contactPccp")}</ButtonLink>
              {email && CONTACT.email && <ButtonExternal href={email} variant="ghost-light" onClick={() => track("contact_click", { channel: "email" })}>{CONTACT.email}</ButtonExternal>}
            </div>
          </Reveal>
          <Reveal delay={120} className="hidden lg:block">
            <div className="zoom shadow-[0_40px_80px_-40px_rgba(0,0,0,0.6)]"><Img k="news/celebrating-the-launch-of-the-polish-chamber-of-commerce-in-the-philippines-pccp/01" alt="" sizes="40vw" className="aspect-[4/3] w-full object-cover" /></div>
          </Reveal>
        </div>
      </section>
    </>
  );
}

function HomeSeo({ locale }: { locale: Locale }) {
  const { t } = useTranslation("seo");
  return <Seo locale={locale} title={t("seo.home.title")} description={t("seo.home.desc")} path="" jsonLd={jsonLd(locale)} />;
}
