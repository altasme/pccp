import { useTranslation } from "react-i18next";
import { useLoaderData } from "react-router-dom";
import { LeaderCard } from "../../components/cards/LeaderCard";
import { NewsCard } from "../../components/cards/NewsCard";
import { Clocks } from "../../components/sections/Clocks";
import { HeroVideo } from "../../components/sections/HeroVideo";
import { SectionHeading } from "../../components/sections/SectionHeading";
import { ButtonExternal, ButtonLink } from "../../components/ui/Button";
import { GuillocheBand, Rosette, Seal } from "../../components/ui/Guilloche";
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

      {/* 1. Hero: a credential over footage. Flat navy tint, engraved double-rule frame, seal, dateline. */}
      <section className="dark-surface relative isolate flex min-h-[min(50rem,calc(100svh-5.25rem))] flex-col overflow-hidden bg-navy-deep text-white">
        {HERO_VIDEO ? <HeroVideo {...HERO_VIDEO} /> : null}
        <div aria-hidden className="absolute inset-0 bg-navy-deep/75" />
        <div aria-hidden className="hero-frame pointer-events-none absolute inset-3 border border-gold/70 sm:inset-5">
          <span className="absolute inset-1.5 border border-gold/40" />
        </div>
        <div className="container-x relative grid flex-1 content-center gap-12 py-14 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:py-16">
          <div className="hero-in">
            <h1 className="display text-white" style={{ fontSize: "clamp(2.5rem, 5.4vw, 4.9rem)" }}>{t("hero.title")}</h1>
            <p className="lede mt-7 max-w-[34rem] text-white/90">{t("hero.body")}</p>
            <div className="mt-10 flex flex-wrap gap-4">
              <ButtonLink to="membership" variant="red">{t("common:btn.exploreMembership")}</ButtonLink>
              <ButtonLink to="about" variant="ghost-light">{t("common:btn.discoverPccp")}</ButtonLink>
            </div>
          </div>
          <div className="hero-seal hidden items-center justify-center lg:flex">
            <Seal text={t("common:brand.seal")} size={260} />
          </div>
        </div>
        <div className="container-x relative pb-9 sm:pb-11">
          <div className="rule-double mb-5 text-gold/70" aria-hidden />
          <Clocks />
        </div>
      </section>

      {/* 2. Introduction: text and a framed print */}
      <section className="section">
        <div className="container-x grid items-center gap-14 lg:grid-cols-[1fr_1.05fr] lg:gap-24">
          <Reveal>
            <h2 className="h2">{t("intro.title")}</h2>
            <div className="prose-pccp mt-7 text-lg text-slate">
              {overview.slice(0, 2).map((p) => <p key={p}>{p}</p>)}
            </div>
            <div className="mt-9"><ButtonLink to="about" variant="outline">{t("intro.cta")}</ButtonLink></div>
          </Reveal>
          <Reveal delay={120}>
            <figure>
              <div className="plate-mat">
                <Img k="news/launch-hero" alt={t("intro.imageAlt")} sizes="(min-width: 1024px) 50vw, 100vw" className="aspect-[4/3] w-full object-cover" />
              </div>
              <figcaption className="label mt-4 !normal-case !tracking-[0.04em] text-slate">{t("intro.caption")}</figcaption>
            </figure>
          </Reveal>
        </div>
      </section>

      {/* 3. What PCCP does: a ruled ledger, no cards, no icons */}
      <section className="section bg-warm">
        <div className="container-x grid gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.6fr)] lg:gap-20">
          <Reveal className="lg:sticky lg:top-32 lg:self-start">
            <SectionHeading title={t("does.title")} />
            <p className="mt-6 max-w-sm text-sm text-slate">{t("does.note")}</p>
          </Reveal>
          <ol className="border-t border-navy">
            {DOES.map((i) => (
              <Reveal as="li" key={i} className="grid gap-3 border-b border-navy/25 py-8 md:grid-cols-[1fr_1.3fr] md:gap-10">
                <h3 className="h3">{t(`does.items.${i}.title`)}</h3>
                <p className="text-slate">{t(`does.items.${i}.body`)}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* 4. The Poland-Philippines connection: dated entries on a navy field with an engraved rosette watermark */}
      <section className="dark-surface relative overflow-hidden bg-navy py-[clamp(4.5rem,9vw,8rem)] text-white">
        <Rosette size={820} lobes={16} layers={30} strokeWidth={0.35} className="pointer-events-none absolute -bottom-72 -right-60 text-gold opacity-[0.16]" />
        <div className="container-x relative">
          <Reveal><SectionHeading title={t("bridge.title")}>{t("bridge.body")}</SectionHeading></Reveal>
          {data.milestones.length > 0 && (
            <ol className="mt-16 grid gap-x-10 gap-y-12 border-t border-gold/70 pt-10 md:grid-cols-2 lg:grid-cols-4">
              {data.milestones.map((m, i) => (
                <Reveal as="li" key={m.id} delay={i * 90}>
                  <p className="label">
                    {m.precision === "range" && m.endDate ? `${formatDayMonth(m.date, locale)} to ${formatDate(m.endDate, locale, "medium")}` : formatDate(m.date, locale, "medium")}
                  </p>
                  <h3 className="mt-4 text-[1.5rem] leading-snug text-white">
                    {m.href ? <LLink to={m.href} className="text-white no-underline hover:underline" lang={isFallback(m.title, locale) ? "en" : undefined}>{pickText(m.title, locale)}</LLink> : pickText(m.title, locale)}
                  </h3>
                  <p className="mt-4 text-[0.95rem] text-white/75" lang={isFallback(m.body, locale) ? "en" : undefined}>{pickText(m.body, locale)}</p>
                </Reveal>
              ))}
            </ol>
          )}
          <Reveal className="mt-16 grid gap-6 border-t border-white/20 pt-8 md:grid-cols-[auto_1fr] md:items-baseline md:gap-12">
            <LLink to="about/history" className="link-arrow">{t("bridge.timeline")}</LLink>
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm text-white/75">
              <span className="mr-2">{t("bridge.trade")}:</span>
              {TRADE_PAGES.map((p, i) => (
                <span key={p.slug} className="inline-flex items-baseline gap-2">
                  {i > 0 && <span aria-hidden className="text-gold">|</span>}
                  <LLink to={`trade-investment/${p.slug}`} className="inline-flex min-h-[2.75rem] items-center text-white underline decoration-white/40 hover:decoration-white">{t(`common:trade.${p.slug}`)}</LLink>
                </span>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* 5. Leadership: three signed plates */}
      {data.leaders.length > 0 && (
        <section className="section">
          <div className="container-x grid gap-14 lg:grid-cols-[0.85fr_1.5fr] lg:gap-20">
            <Reveal className="lg:self-center">
              <h2 className="h2">{t("leadership.title")}</h2>
              <p className="lede mt-6">{t("about:leadership.lede")}</p>
              <div className="mt-9"><ButtonLink to="about/leadership" variant="outline">{t("leadership.cta")}</ButtonLink></div>
            </Reveal>
            <ul className="grid gap-8 sm:grid-cols-3">
              {data.leaders.map((l, i) => (
                <Reveal as="li" key={l.id} delay={i * 110}><LeaderCard leader={l} size="sm" /></Reveal>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* 6. Recent activity: framed plates with captions beneath */}
      {data.mosaic.length >= 4 && (
        <section className="section-tight bg-warm">
          <div className="container-x">
            <div className="flex flex-wrap items-end justify-between gap-6 border-b border-navy pb-6">
              <Reveal><SectionHeading title={t("activity.title")} /></Reveal>
              <Reveal><LLink to="events" className="link-arrow">{t("activity.cta")}</LLink></Reveal>
            </div>
            <ul className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
              {data.mosaic.slice(0, 4).map((n, i) => (
                <Reveal as="li" key={n.slug} delay={i * 80}>
                  <LLink to={`news/${n.slug}`} className="group block no-underline">
                    <div className="plate-mat zoom overflow-hidden">
                      <Img k={n.cover.key} alt="" sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" className="aspect-[3/2] w-full object-cover" />
                    </div>
                    <p className="mt-4 font-display text-xl leading-snug text-navy group-hover:underline" lang={isFallback(n.title, locale) ? "en" : undefined}>{pickText(n.title, locale)}</p>
                  </LLink>
                </Reveal>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* 7. Membership: three certificate plates */}
      <section className="section">
        <div className="container-x">
          <Reveal className="grid items-end gap-8 lg:grid-cols-[1.2fr_1fr]">
            <SectionHeading title={t("membership.title")}>{t("membership:lede")}</SectionHeading>
            <div className="flex flex-wrap gap-4 lg:justify-end">
              <ButtonLink to="membership" variant="outline">{t("common:btn.exploreMembership")}</ButtonLink>
              <ButtonLink to="membership/apply" variant="red" onClick={() => track("membership_apply_click", { channel: "home" })}>{t("common:btn.applyMembership")}</ButtonLink>
            </div>
          </Reveal>
          <ul className="mt-14 grid gap-6 md:grid-cols-3">
            {data.categories.map((c, i) => (
              <Reveal as="li" key={c.slug} delay={i * 100}>
                <LLink to={`membership#${c.slug}`} className="plate group flex h-full flex-col px-8 pb-9 pt-10 no-underline transition-colors hover:bg-white">
                  <GuillocheBand height={22} className="mb-8 block text-navy/55" />
                  <h3 className="h3">{pickText(c.name, locale)}</h3>
                  <p className="mt-4 flex-1 text-slate">{pickText(c.description, locale)}</p>
                  <span className="link-arrow mt-9 self-start">{t("common:btn.learnMore")}</span>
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
            <Reveal className="flex flex-wrap items-end justify-between gap-4 border-b border-navy pb-6">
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
            <Reveal className="border-b border-navy pb-6"><SectionHeading title={t("events.title")} as="h2" /></Reveal>
            <Reveal delay={100} className="mt-10">
              <p className="font-display text-2xl leading-snug text-navy">{t("events.empty")}</p>
              <div className="mt-8"><LLink to="events" className="link-arrow">{t("events.cta")}</LLink></div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 10. Closing: the seal and the invitation */}
      <section className="dark-surface relative overflow-hidden bg-navy-deep py-[clamp(4.5rem,10vw,8.5rem)] text-white">
        <div className="container-x relative grid items-center gap-12 lg:grid-cols-[auto_1.5fr_1fr] lg:gap-16">
          <Reveal className="hidden lg:block"><Seal text={t("common:brand.seal")} size={180} /></Reveal>
          <Reveal>
            <h2 className="display text-white" style={{ fontSize: "clamp(2.1rem, 4.4vw, 3.7rem)" }}>{t("cta.title")}</h2>
            <p className="lede mt-6">{t("cta.body")}</p>
          </Reveal>
          <Reveal delay={120} className="flex flex-wrap gap-4 lg:justify-end">
            <ButtonLink to="contact" variant="light">{t("common:btn.contactPccp")}</ButtonLink>
            {email && CONTACT.email && <ButtonExternal href={email} variant="ghost-light" onClick={() => track("contact_click", { channel: "email" })}>{CONTACT.email}</ButtonExternal>}
          </Reveal>
        </div>
        <GuillocheBand height={26} className="absolute inset-x-0 bottom-0 text-gold/45" />
      </section>
    </>
  );
}

function HomeSeo({ locale }: { locale: Locale }) {
  const { t } = useTranslation("seo");
  return <Seo locale={locale} title={t("seo.home.title")} description={t("seo.home.desc")} path="" jsonLd={jsonLd(locale)} />;
}
