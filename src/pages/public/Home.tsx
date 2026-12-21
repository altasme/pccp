import { Building2, CalendarDays, Handshake, Landmark, Plane, Presentation, TrendingUp } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useLoaderData } from "react-router-dom";
import { LeaderCard } from "../../components/cards/LeaderCard";
import { NewsCard } from "../../components/cards/NewsCard";
import { Clocks } from "../../components/sections/Clocks";
import { HeroMap } from "../../components/sections/HeroMap";
import { SectionHeading } from "../../components/sections/SectionHeading";
import { ButtonExternal, ButtonLink } from "../../components/ui/Button";
import { Img } from "../../components/ui/Img";
import { Reveal } from "../../components/ui/Reveal";
import { TRADE_PAGES } from "../../content/pages/trade";
import { getAbout, getHistory, getLeadership, getMembership, getNewsList } from "../../content/getContent";
import { CONTACT, ORG } from "../../content/site";
import type { Locale, Localized, Leader, Milestone, MembershipCategory, NewsSummary } from "../../content/types";
import { contactSubject, mailto } from "../../lib/cta";
import { formatDate, formatDayMonth } from "../../lib/format";
import { LLink, isFallback, pickAny, pickText, useLocale } from "../../lib/locale-context";
import { abs, Seo } from "../../lib/seo";
import { track } from "../../lib/analytics";

type Data = {
  overview: Localized<string[]>;
  news: NewsSummary[]; mosaic: NewsSummary[]; leaders: Leader[]; milestones: Milestone[]; categories: MembershipCategory[];
};

export async function loader(): Promise<Data> {
  const [about, news, leaders, history, membership] = await Promise.all([getAbout(), getNewsList(), getLeadership(), getHistory(), getMembership()]);
  return { overview: about.overview, news: news.slice(0, 3), mosaic: news.slice(3, 8), leaders, milestones: history.slice(0, 4), categories: membership.categories };
}

const DOES = [
  { icon: Handshake }, { icon: TrendingUp }, { icon: Landmark }, { icon: Plane }, { icon: Presentation }, { icon: Building2 },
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
  const overview = pickAny(data.overview, locale) ?? [];
  const email = mailto(contactSubject(locale));
  return (
    <>
      <HomeSeo locale={locale} />

      {/* 1. Hero */}
      <section className="dark-surface relative isolate overflow-hidden bg-navy-deep text-white">
        <div aria-hidden className="graticule absolute inset-0 opacity-70" />
        <div aria-hidden className="absolute -right-40 top-0 h-[44rem] w-[44rem] rounded-full bg-[radial-gradient(circle,rgba(36,87,140,0.45),transparent_65%)]" />
        <div className="container-x relative grid items-center gap-10 py-14 lg:min-h-[min(46rem,calc(100svh-5rem))] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-6 lg:py-20">
          <div className="hero-in">
            <p className="eyebrow">{t("hero.eyebrow")}</p>
            <h1 className="display mt-6 text-white" style={{ fontSize: "clamp(2.3rem, 4.6vw, 4.4rem)" }}>{t("hero.title")}</h1>
            <p className="lede mt-6">{t("hero.body")}</p>
            <div className="mt-9 flex flex-wrap gap-4">
              <ButtonLink to="membership" variant="red">{t("common:btn.exploreMembership")}</ButtonLink>
              <ButtonLink to="about" variant="ghost-light">{t("common:btn.discoverPccp")}</ButtonLink>
            </div>
            <Clocks />
          </div>
          <div className="relative lg:-mr-16 xl:-mr-28">
            <HeroMap label={t("hero.mapLabel")} warsaw={t("common:time.warsaw")} manila={t("common:time.manila")} />
          </div>
        </div>
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-red via-red to-white" />
      </section>

      {/* 2. Introduction */}
      <section className="section">
        <div className="container-x grid items-center gap-14 lg:grid-cols-[1fr_1.05fr] lg:gap-20">
          <Reveal>
            <p className="eyebrow">{t("intro.eyebrow")}</p>
            <h2 className="h2 mt-4">{t("intro.title")}</h2>
            <div className="prose-pccp mt-6 text-lg text-slate">
              {overview.slice(0, 2).map((p) => <p key={p}>{p}</p>)}
            </div>
            <div className="mt-8"><ButtonLink to="about" variant="outline">{t("intro.cta")}</ButtonLink></div>
          </Reveal>
          <Reveal delay={120} className="relative">
            <div aria-hidden className="absolute -bottom-5 -left-5 h-3/4 w-3/4 rounded-xl bg-red" />
            <figure className="relative">
              <Img k="news/launch-hero" alt={t("intro.imageAlt")} sizes="(min-width: 1024px) 50vw, 100vw" className="aspect-[4/3] w-full rounded-xl object-cover shadow-[0_30px_70px_-30px_rgba(11,29,48,0.6)]" />
              <figcaption className="mt-3 rounded-b-xl bg-white/0 text-sm text-slate lg:pl-1">{t("intro.caption")}</figcaption>
            </figure>
          </Reveal>
        </div>
      </section>

      {/* 3. What PCCP does */}
      <section className="section bg-warm">
        <div className="container-x">
          <Reveal><SectionHeading eyebrow={t("does.eyebrow")} title={t("does.title")} /></Reveal>
          <ol className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {DOES.map(({ icon: Icon }, i) => (
              <Reveal as="li" key={i} delay={(i % 3) * 90} className="group relative flex flex-col overflow-hidden rounded-xl border border-line bg-white p-8">
                <span aria-hidden className="absolute inset-x-0 top-0 h-1 origin-left scale-x-[0.18] bg-red transition-transform duration-700 group-hover:scale-x-100" />
                <div className="flex items-center justify-between">
                  <span className="grid h-12 w-12 place-items-center rounded-lg bg-navy text-white"><Icon size={22} aria-hidden /></span>
                  <span aria-hidden className="font-display text-5xl font-extrabold tracking-tighter text-navy/10">{String(i + 1).padStart(2, "0")}</span>
                </div>
                <h3 className="h3 mt-6">{t(`does.items.${i}.title`)}</h3>
                <p className="mt-3 text-slate">{t(`does.items.${i}.body`)}</p>
              </Reveal>
            ))}
          </ol>
          <p className="mt-6 text-sm text-slate">{t("does.note")}</p>
        </div>
      </section>

      {/* 4. The Poland-Philippines connection */}
      <section className="dark-surface relative overflow-hidden bg-navy py-[clamp(4rem,9vw,8rem)] text-white">
        <div aria-hidden className="graticule pointer-events-none absolute inset-0 opacity-60" />
        <div className="container-x relative">
          <Reveal><SectionHeading eyebrow={t("bridge.eyebrow")} title={t("bridge.title")}>{t("bridge.body")}</SectionHeading></Reveal>
          {data.milestones.length > 0 && (
            <ol className="relative mt-16 grid gap-10 md:grid-cols-2 lg:grid-cols-4 lg:gap-8">
              <span aria-hidden className="absolute left-0 right-0 top-[0.55rem] hidden h-px bg-white/25 lg:block" />
              {data.milestones.map((m, i) => (
                <Reveal as="li" key={m.id} delay={i * 100} className="relative">
                  <span aria-hidden className="relative z-10 mb-6 block h-3 w-3 rounded-full bg-red ring-4 ring-navy" />
                  <p className="font-display text-sm font-bold uppercase tracking-[0.14em] text-gold">
                    {m.precision === "range" && m.endDate ? `${formatDayMonth(m.date, locale)} to ${formatDate(m.endDate, locale, "medium")}` : formatDate(m.date, locale, "medium")}
                  </p>
                  <h3 className="mt-3 font-display text-xl font-bold leading-snug text-white">
                    {m.href ? <LLink to={m.href} className="text-white no-underline hover:underline" lang={isFallback(m.title, locale) ? "en" : undefined}>{pickText(m.title, locale)}</LLink> : pickText(m.title, locale)}
                  </h3>
                  <p className="mt-3 text-[0.95rem] text-white/70" lang={isFallback(m.body, locale) ? "en" : undefined}>{pickText(m.body, locale)}</p>
                </Reveal>
              ))}
            </ol>
          )}
          <Reveal className="mt-14 flex flex-wrap items-center gap-x-8 gap-y-4 border-t border-white/15 pt-8">
            <LLink to="about/history" className="link-arrow">{t("bridge.timeline")}</LLink>
            <span className="text-sm text-white/60">{t("bridge.trade")}:</span>
            <ul className="flex flex-wrap gap-2">
              {TRADE_PAGES.map((p) => (
                <li key={p.slug}><LLink to={`trade-investment/${p.slug}`} className="inline-flex min-h-[2.75rem] items-center rounded-full border border-white/30 px-4 text-sm text-white no-underline transition-colors hover:bg-white hover:text-navy">{t(`common:trade.${p.slug}`)}</LLink></li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* 5. Leadership */}
      {data.leaders.length > 0 && (
        <section className="section">
          <div className="container-x grid items-center gap-14 lg:grid-cols-[0.9fr_1.4fr]">
            <Reveal>
              <p className="eyebrow">{t("leadership.eyebrow")}</p>
              <h2 className="h2 mt-4">{t("leadership.title")}</h2>
              <p className="lede mt-5">{t("about:leadership.lede")}</p>
              <div className="mt-8"><ButtonLink to="about/leadership" variant="outline">{t("leadership.cta")}</ButtonLink></div>
            </Reveal>
            <ul className="grid gap-10 sm:grid-cols-3">
              {data.leaders.map((l, i) => (
                <Reveal as="li" key={l.id} delay={i * 110} className="group"><LeaderCard leader={l} size="sm" /></Reveal>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* 6. Recent activity mosaic */}
      {data.mosaic.length >= 5 && (
        <section className="section-tight bg-warm">
          <div className="container-x">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <Reveal><SectionHeading eyebrow={t("activity.eyebrow")} title={t("activity.title")} /></Reveal>
              <Reveal><LLink to="events" className="link-arrow">{t("activity.cta")}</LLink></Reveal>
            </div>
            <ul className="mt-12 grid auto-rows-[11rem] gap-3 sm:auto-rows-[13rem] md:grid-cols-4 lg:auto-rows-[15rem]">
              {data.mosaic.slice(0, 5).map((n, i) => (
                <Reveal as="li" key={n.slug} delay={i * 80} className={`zoom group relative overflow-hidden rounded-xl bg-navy ${i === 0 ? "md:col-span-2 md:row-span-2" : ""} ${i === 3 ? "md:col-span-2" : ""}`}>
                  <Img k={n.cover.key} alt="" sizes={i === 0 ? "(min-width: 768px) 50vw, 100vw" : "(min-width: 768px) 25vw, 100vw"} className="absolute inset-0 h-full w-full object-cover" />
                  <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-navy-deep/90 via-navy-deep/10 to-transparent" />
                  <LLink to={`news/${n.slug}`} className="absolute inset-0 flex items-end p-5 text-white no-underline">
                    <span className="font-display text-base font-bold leading-snug md:text-lg" lang={isFallback(n.title, locale) ? "en" : undefined}>{pickText(n.title, locale)}</span>
                  </LLink>
                </Reveal>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* 7. Membership */}
      <section className="section">
        <div className="container-x">
          <Reveal className="grid items-end gap-8 lg:grid-cols-[1.2fr_1fr]">
            <SectionHeading eyebrow={t("membership.eyebrow")} title={t("membership.title")}>{t("membership:lede")}</SectionHeading>
            <div className="flex flex-wrap gap-4 lg:justify-end">
              <ButtonLink to="membership" variant="outline">{t("common:btn.exploreMembership")}</ButtonLink>
              <ButtonLink to="membership/apply" variant="red" onClick={() => track("membership_apply_click", { channel: "home" })}>{t("common:btn.applyMembership")}</ButtonLink>
            </div>
          </Reveal>
          <ul className="mt-12 grid gap-5 md:grid-cols-3">
            {data.categories.map((c, i) => (
              <Reveal as="li" key={c.slug} delay={i * 100}>
                <LLink to={`membership#${c.slug}`} className="card-lift group flex h-full flex-col rounded-xl border border-line bg-white p-8 no-underline">
                  <span aria-hidden className="mb-8 block h-1 w-12 bg-red transition-all duration-500 group-hover:w-24" />
                  <h3 className="h3">{pickText(c.name, locale)}</h3>
                  <p className="mt-3 flex-1 text-slate">{pickText(c.description, locale)}</p>
                  <span className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-navy">{t("common:btn.learnMore")}</span>
                </LLink>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* 8 + 9. News and events */}
      <section className="section bg-warm">
        <div className="container-x grid gap-14 lg:grid-cols-[2fr_1fr]">
          <div>
            <Reveal className="flex flex-wrap items-end justify-between gap-4">
              <SectionHeading eyebrow={t("news.eyebrow")} title={t("news.title")} />
              <LLink to="news" className="link-arrow">{t("common:btn.viewAll")}</LLink>
            </Reveal>
            {data.news.length ? (
              <ul className="mt-10 grid gap-5 sm:grid-cols-2">
                {data.news.map((n, i) => (
                  <Reveal as="li" key={n.slug} delay={i * 90} className={i === 0 ? "sm:col-span-2" : ""}><NewsCard item={n} variant={i === 0 ? "feature" : "default"} /></Reveal>
                ))}
              </ul>
            ) : <p className="mt-10 text-slate">{t("news.empty")}</p>}
          </div>
          <div>
            <Reveal><SectionHeading eyebrow={t("events.eyebrow")} title={t("events.title")} as="h2" /></Reveal>
            <Reveal delay={100} className="mt-10 rounded-xl border border-dashed border-slate/50 bg-white p-8">
              <CalendarDays size={28} aria-hidden className="text-navy" />
              <p className="mt-4 text-lg text-navy">{t("events.empty")}</p>
              <div className="mt-6"><LLink to="events" className="link-arrow">{t("events.cta")}</LLink></div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 10. Partnership CTA */}
      <section className="dark-surface relative overflow-hidden bg-navy-deep py-[clamp(4.5rem,10vw,8rem)] text-white">
        <div aria-hidden className="graticule pointer-events-none absolute inset-0 opacity-60" />
        <div aria-hidden className="absolute -left-24 top-0 h-full w-2 bg-red" />
        <div className="container-x relative grid items-center gap-10 lg:grid-cols-[1.4fr_1fr]">
          <Reveal>
            <h2 className="display text-white" style={{ fontSize: "clamp(2rem, 4.6vw, 3.8rem)" }}>{t("cta.title")}</h2>
            <p className="lede mt-6">{t("cta.body")}</p>
          </Reveal>
          <Reveal delay={120} className="flex flex-wrap gap-4 lg:justify-end">
            <ButtonLink to="contact" variant="light">{t("common:btn.contactPccp")}</ButtonLink>
            {email && CONTACT.email && <ButtonExternal href={email} variant="ghost-light" onClick={() => track("contact_click", { channel: "email" })}>{CONTACT.email}</ButtonExternal>}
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
