import { useTranslation } from "react-i18next";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { useLoaderData } from "react-router-dom";
import { LeaderCard } from "../../components/cards/LeaderCard";
import { NewsCard } from "../../components/cards/NewsCard";
import { HeroVideo } from "../../components/sections/HeroVideo";
import { SectionHeading } from "../../components/sections/SectionHeading";
import { ButtonExternal, ButtonLink } from "../../components/ui/Button";
import { Img } from "../../components/ui/Img";
import { Reveal } from "../../components/ui/Reveal";
import { TRADE_PAGES } from "../../content/pages/trade";
import { getAbout, getHistory, getLeadership, getMembership, getNewsList } from "../../content/getContent";
import { CONTACT, HERO_VIDEO, ORG } from "../../content/site";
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
  const overview = pickAny(data.overview, locale) ?? [];
  const email = mailto(contactSubject(locale));
  return (
    <>
      <HomeSeo locale={locale} />

      {/* 1. Hero: full-bleed footage with film grain, headline anchored low and left, quick links along the foot. */}
      <section className="dark-surface relative isolate flex min-h-[min(48rem,calc(100svh-4.5rem))] flex-col overflow-hidden bg-navy-deep text-white">
        {HERO_VIDEO ? <HeroVideo {...HERO_VIDEO} /> : null}
        <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-navy-deep/85 via-navy-deep/50 to-navy-deep/10" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-navy-deep/80 to-transparent" />
        <div aria-hidden className="grain" />
        <div className="container-x relative flex w-full flex-1 items-end pb-12 pt-28 sm:pb-16 lg:pb-20">
          <div className="hero-in max-w-3xl">
            <h1 className="display text-white" style={{ fontSize: "clamp(2.3rem, 4.8vw, 4.3rem)" }}>{t("hero.title")}</h1>
            <p className="lede mt-6 max-w-[36rem] text-white/90">{t("hero.body")}</p>
            <div className="mt-9 flex flex-wrap gap-4">
              <ButtonLink to="membership" variant="red">{t("common:btn.exploreMembership")}</ButtonLink>
              <ButtonLink to="about" variant="ghost-light">{t("common:btn.discoverPccp")}</ButtonLink>
            </div>
          </div>
        </div>
        <nav aria-label={t("common:footer.explore")} className="relative border-t border-white/20 bg-navy-deep/70">
          <ul className="container-x grid grid-cols-2 sm:grid-cols-4 sm:divide-x sm:divide-white/15">
            {HERO_LINKS.map((l) => (
              <li key={l.to} className="border-b border-white/10 even:pl-5 sm:border-b-0 sm:even:pl-0">
                <LLink to={l.to} className="group flex min-h-[4.25rem] items-center justify-between gap-3 text-[0.95rem] font-semibold text-white no-underline transition-colors hover:text-white sm:px-6 sm:first:pl-0">
                  <span className="group-hover:underline group-hover:underline-offset-4">{t(l.key)}</span>
                  <ArrowUpRight size={18} aria-hidden className="flex-none text-white/70 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </LLink>
              </li>
            ))}
          </ul>
        </nav>
      </section>

      {/* 2. Introduction: a photograph and two paragraphs */}
      <section className="section">
        <div className="container-x grid items-center gap-12 lg:grid-cols-[1.05fr_1fr] lg:gap-20">
          <Reveal>
            <figure>
              <div className="zoom">
                <Img k="news/launch-hero" alt={t("intro.imageAlt")} sizes="(min-width: 1024px) 50vw, 100vw" className="aspect-[4/3] w-full object-cover" />
              </div>
              <figcaption className="label mt-3">{t("intro.caption")}</figcaption>
            </figure>
          </Reveal>
          <Reveal delay={120}>
            <h2 className="h2">{t("intro.title")}</h2>
            <div className="prose-pccp mt-6 text-lg text-slate">
              {overview.slice(0, 2).map((p) => <p key={p}>{p}</p>)}
            </div>
            <div className="mt-8"><ButtonLink to="about" variant="outline">{t("intro.cta")}</ButtonLink></div>
          </Reveal>
        </div>
      </section>

      {/* 3. What PCCP does */}
      <section className="section-tight bg-warm">
        <div className="container-x">
          <Reveal className="grid gap-6 lg:grid-cols-[1fr_1fr] lg:items-end">
            <SectionHeading title={t("does.title")} />
            <p className="max-w-md text-slate lg:justify-self-end">{t("does.note")}</p>
          </Reveal>
          <ul className="mt-14 grid gap-x-12 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {DOES.map((i) => (
              <Reveal as="li" key={i} delay={(i % 3) * 80} className="border-t-2 border-navy pt-6">
                <h3 className="h3">{t(`does.items.${i}.title`)}</h3>
                <p className="mt-3 text-slate">{t(`does.items.${i}.body`)}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* 4. The Poland-Philippines connection */}
      <section className="dark-surface bg-navy py-[clamp(4.5rem,9vw,8rem)] text-white">
        <div className="container-x grid gap-14 lg:grid-cols-[1fr_1.2fr] lg:gap-24">
          <Reveal>
            <SectionHeading title={t("bridge.title")}>{t("bridge.body")}</SectionHeading>
            <div className="mt-8"><LLink to="about/history" className="link-arrow">{t("bridge.timeline")}</LLink></div>
            <div className="mt-12 text-sm text-white/75">
              <p className="mb-2 font-semibold text-white">{t("bridge.trade")}</p>
              <ul className="flex flex-col">
                {TRADE_PAGES.map((p) => (
                  <li key={p.slug}><LLink to={`trade-investment/${p.slug}`} className="inline-flex min-h-[2.75rem] items-center text-white underline decoration-white/40 hover:decoration-white">{t(`common:trade.${p.slug}`)}</LLink></li>
                ))}
              </ul>
            </div>
          </Reveal>
          {data.milestones.length > 0 && (
            <ol className="divide-y divide-white/20 border-y border-white/20">
              {data.milestones.map((m, i) => (
                <Reveal as="li" key={m.id} delay={i * 80} className="grid gap-2 py-6 sm:grid-cols-[9rem_1fr] sm:gap-8">
                  <p className="label">
                    {m.precision === "range" && m.endDate ? `${formatDayMonth(m.date, locale)} to ${formatDate(m.endDate, locale, "medium")}` : formatDate(m.date, locale, "medium")}
                  </p>
                  <div>
                    <h3 className="text-xl text-white">
                      {m.href ? <LLink to={m.href} className="text-white no-underline hover:underline" lang={isFallback(m.title, locale) ? "en" : undefined}>{pickText(m.title, locale)}</LLink> : pickText(m.title, locale)}
                    </h3>
                    <p className="mt-2 text-[0.95rem] text-white/75" lang={isFallback(m.body, locale) ? "en" : undefined}>{pickText(m.body, locale)}</p>
                  </div>
                </Reveal>
              ))}
            </ol>
          )}
        </div>
      </section>

      {/* 5. Leadership */}
      {data.leaders.length > 0 && (
        <section className="section">
          <div className="container-x grid gap-14 lg:grid-cols-[0.85fr_1.5fr] lg:gap-20">
            <Reveal className="lg:self-center">
              <h2 className="h2">{t("leadership.title")}</h2>
              <p className="lede mt-5">{t("about:leadership.lede")}</p>
              <div className="mt-8"><ButtonLink to="about/leadership" variant="outline">{t("leadership.cta")}</ButtonLink></div>
            </Reveal>
            <ul className="grid gap-8 sm:grid-cols-3">
              {data.leaders.map((l, i) => (
                <Reveal as="li" key={l.id} delay={i * 110}><LeaderCard leader={l} size="sm" /></Reveal>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* 6. Recent activity: a photo row */}
      {data.mosaic.length >= 4 && (
        <section className="section-tight bg-warm">
          <div className="container-x">
            <div className="flex flex-wrap items-baseline justify-between gap-6">
              <Reveal><SectionHeading title={t("activity.title")} /></Reveal>
              <Reveal><LLink to="events" className="link-arrow">{t("activity.cta")}</LLink></Reveal>
            </div>
            <ul className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
              {data.mosaic.slice(0, 4).map((n, i) => (
                <Reveal as="li" key={n.slug} delay={i * 80}>
                  <LLink to={`news/${n.slug}`} className="group block no-underline">
                    <div className="zoom">
                      <Img k={n.cover.key} alt="" sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" className="aspect-[3/2] w-full object-cover" />
                    </div>
                    <p className="mt-4 font-display text-lg font-bold leading-snug tracking-tight text-navy group-hover:underline" lang={isFallback(n.title, locale) ? "en" : undefined}>{pickText(n.title, locale)}</p>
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
            <SectionHeading title={t("membership.title")}>{t("membership:lede")}</SectionHeading>
            <div className="flex flex-wrap gap-4 lg:justify-end">
              <ButtonLink to="membership" variant="outline">{t("common:btn.exploreMembership")}</ButtonLink>
              <ButtonLink to="membership/apply" variant="red" onClick={() => track("membership_apply_click", { channel: "home" })}>{t("common:btn.applyMembership")}</ButtonLink>
            </div>
          </Reveal>
          <ul className="mt-12 grid gap-6 md:grid-cols-3">
            {data.categories.map((c, i) => (
              <Reveal as="li" key={c.slug} delay={i * 100}>
                <LLink to={`membership#${c.slug}`} className="plate group flex h-full flex-col p-8 no-underline transition-shadow hover:shadow-[0_18px_40px_-24px_rgba(11,29,48,0.35)]">
                  <h3 className="h3">{pickText(c.name, locale)}</h3>
                  <p className="mt-3 flex-1 text-slate">{pickText(c.description, locale)}</p>
                  <span className="link-arrow mt-8 self-start">{t("common:btn.learnMore")}<ArrowRight size={16} aria-hidden className="arrow" /></span>
                </LLink>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* 8 + 9. News and events */}
      <section className="section bg-warm">
        <div className="container-x grid gap-16 lg:grid-cols-[2fr_1fr]">
          <div>
            <Reveal className="flex flex-wrap items-baseline justify-between gap-4">
              <SectionHeading title={t("news.title")} />
              <LLink to="news" className="link-arrow">{t("common:btn.viewAll")}</LLink>
            </Reveal>
            {data.news.length ? (
              <ul className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2">
                {data.news.map((n, i) => (
                  <Reveal as="li" key={n.slug} delay={i * 90} className={i === 0 ? "sm:col-span-2" : ""}><NewsCard item={n} variant={i === 0 ? "feature" : "default"} /></Reveal>
                ))}
              </ul>
            ) : <p className="mt-10 text-slate">{t("news.empty")}</p>}
          </div>
          <div>
            <Reveal><SectionHeading title={t("events.title")} as="h2" /></Reveal>
            <Reveal delay={100} className="plate mt-10 p-7">
              <p className="font-display text-xl font-bold leading-snug tracking-tight text-navy">{t("events.empty")}</p>
              <div className="mt-6"><LLink to="events" className="link-arrow">{t("events.cta")}</LLink></div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 10. Closing: a photograph and the invitation */}
      <section className="dark-surface relative isolate overflow-hidden bg-navy-deep py-[clamp(5rem,11vw,9rem)] text-white">
        <Img k="news/poland-philippines-it-business-summit-2025/02" alt="" sizes="100vw" className="absolute inset-0 -z-10 h-full w-full object-cover" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-navy-deep/80" />
        <div className="container-x relative grid items-end gap-10 lg:grid-cols-[1.6fr_1fr] lg:gap-16">
          <Reveal>
            <h2 className="display text-white" style={{ fontSize: "clamp(2.1rem, 4.6vw, 3.8rem)" }}>{t("cta.title")}</h2>
            <p className="lede mt-5">{t("cta.body")}</p>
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
