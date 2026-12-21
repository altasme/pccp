import { useTranslation } from "react-i18next";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { useLoaderData } from "react-router-dom";
import { LeaderCard } from "../../components/cards/LeaderCard";
import { NewsCard } from "../../components/cards/NewsCard";
import { HeroRoute } from "../../components/sections/HeroRoute";
import { HeroVideo } from "../../components/sections/HeroVideo";
import { Logo } from "../../components/layout/Logo";
import { RiseWords } from "../../components/ui/RiseWords";
import { Still } from "../../components/ui/Still";
import { useCityTimes } from "../../lib/useCityTimes";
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
const MEMBER_STILLS = ["manila", "meeting", "flags-pl"] as const;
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
  const times = useCityTimes();
  return (
    <>
      <HomeSeo locale={locale} />

      <div aria-hidden className="intro-curtain"><Logo height={72} plate /></div>

      {/* 1. Hero: footage with film grain, a kinetic headline, a route line between the two capitals, quick links. */}
      <section className="dark-surface relative isolate flex min-h-[min(54rem,calc(100svh-4.5rem))] flex-col overflow-hidden bg-navy-deep text-white">
        {HERO_VIDEO ? <HeroVideo {...HERO_VIDEO} /> : null}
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
        <div className="relative"><HeroRoute /></div>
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

      {/* 2. Introduction: an overlapping pair of photographs and a large statement */}
      <section className="section overflow-hidden">
        <div className="container-x grid items-center gap-16 lg:grid-cols-12 lg:gap-8">
          <Reveal className="relative lg:col-span-6">
            <figure>
              <div className="zoom">
                <Img k="news/launch-hero" alt={t("intro.imageAlt")} sizes="(min-width: 1024px) 50vw, 100vw" className="aspect-[4/3] w-full object-cover" />
              </div>
              <figcaption className="label mt-3 max-w-[60%]">{t("intro.caption")}</figcaption>
            </figure>
            <Still name="flags-pl" className="absolute -bottom-12 right-0 hidden aspect-square w-[42%] rounded-xl border-[10px] border-white object-cover shadow-[0_30px_60px_-30px_rgba(11,29,48,0.55)] sm:block lg:-right-12" sizes="22vw" />
          </Reveal>
          <Reveal delay={120} className="lg:col-span-5 lg:col-start-8">
            <h2 className="h2" style={{ fontSize: "clamp(2.4rem, 4.6vw, 4.2rem)" }}>{t("intro.title")}</h2>
            <div className="prose-pccp mt-7 text-lg text-slate">
              {overview.slice(0, 2).map((p) => <p key={p}>{p}</p>)}
            </div>
            <div className="mt-9"><ButtonLink to="about" variant="outline">{t("intro.cta")}</ButtonLink></div>
          </Reveal>
        </div>
      </section>

      {/* 3. Two countries: split screen with live local time */}
      <section aria-labelledby="cities-title" className="dark-surface relative grid bg-navy-deep text-white md:grid-cols-2">
        <h2 id="cities-title" className="sr-only">{t("cities.title")}</h2>
        {[
          { still: "oldtown", country: "cities.poland", city: "common:time.warsaw", time: times.warsaw },
          { still: "manila", country: "cities.philippines", city: "common:time.manila", time: times.manila },
        ].map((c) => (
          <div key={c.still} className="relative isolate flex min-h-[26rem] items-end overflow-hidden md:min-h-[38rem]">
            <Still name={c.still} className="absolute inset-0 -z-10 h-full w-full object-cover" sizes="(min-width: 768px) 50vw, 100vw" />
            <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-navy-deep/90 via-navy-deep/30 to-navy-deep/10" />
            <div aria-hidden className="grain grain-static" />
            <Reveal className="relative p-8 sm:p-12 lg:p-16">
              <p className="label">{t(c.city)}</p>
              <p className="mt-2 font-display text-[clamp(3.6rem,8.5vw,7.5rem)] font-extrabold leading-none tabular-nums tracking-tight">{c.time}</p>
              <p className="mt-4 font-display text-2xl font-bold sm:text-3xl">{t(c.country)}</p>
            </Reveal>
          </div>
        ))}
        <div className="absolute left-1/2 top-1/2 z-10 hidden h-20 w-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-red font-display text-lg font-bold text-white shadow-[0_18px_40px_-18px_rgba(0,0,0,0.6)] md:flex" role="img" aria-label={t("common:time.ahead", { count: times.diff })}>+{times.diff}h</div>
      </section>

      {/* 4. What PCCP does: sticky photograph, large list */}
      <section className="section bg-warm">
        <div className="container-x grid gap-14 lg:grid-cols-12 lg:gap-10">
          <Reveal className="lg:col-span-5">
            <div className="lg:sticky lg:top-28">
              <h2 className="h2" style={{ fontSize: "clamp(2.2rem, 4.2vw, 3.8rem)" }}>{t("does.title")}</h2>
              <p className="mt-5 max-w-sm text-slate">{t("does.note")}</p>
              <div className="zoom mt-10"><Still name="meeting" className="aspect-[4/3] w-full object-cover object-[28%_50%]" sizes="(min-width: 1024px) 40vw, 100vw" /></div>
            </div>
          </Reveal>
          <ul className="divide-y divide-navy/15 border-y border-navy/15 lg:col-span-6 lg:col-start-7">
            {DOES.map((i) => (
              <Reveal as="li" key={i} className="group py-9 transition-colors">
                <h3 className="font-display text-[clamp(1.5rem,2.3vw,2.1rem)] font-bold leading-tight tracking-tight text-navy">{t(`does.items.${i}.title`)}</h3>
                <p className="mt-3 max-w-xl text-slate">{t(`does.items.${i}.body`)}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* 5. The Poland-Philippines connection: dated entries */}
      <section className="dark-surface bg-navy py-[clamp(5rem,10vw,9rem)] text-white">
        <div className="container-x grid gap-14 lg:grid-cols-[1fr_1.2fr] lg:gap-24">
          <Reveal>
            <h2 className="h2 text-white" style={{ fontSize: "clamp(2.2rem, 4.2vw, 3.8rem)" }}>{t("bridge.title")}</h2>
            <p className="lede mt-5">{t("bridge.body")}</p>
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
                <Reveal as="li" key={m.id} delay={i * 80} className="grid gap-2 py-7 sm:grid-cols-[9rem_1fr] sm:gap-8">
                  <p className="label">
                    {m.precision === "range" && m.endDate ? `${formatDayMonth(m.date, locale)} to ${formatDate(m.endDate, locale, "medium")}` : formatDate(m.date, locale, "medium")}
                  </p>
                  <div>
                    <h3 className="text-xl text-white sm:text-2xl">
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

      {/* 6. Leadership */}
      {data.leaders.length > 0 && (
        <section className="section">
          <div className="container-x grid gap-14 lg:grid-cols-[0.85fr_1.5fr] lg:gap-20">
            <Reveal className="lg:self-center">
              <h2 className="h2" style={{ fontSize: "clamp(2.2rem, 4.2vw, 3.8rem)" }}>{t("leadership.title")}</h2>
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

      {/* 7. Recent activity: a horizontal photo reel that bleeds off the right edge */}
      {data.mosaic.length >= 3 && (
        <section className="section-tight overflow-hidden bg-warm">
          <div className="container-x flex flex-wrap items-baseline justify-between gap-6">
            <Reveal><h2 className="h2" style={{ fontSize: "clamp(2.2rem, 4.2vw, 3.8rem)" }}>{t("activity.title")}</h2></Reveal>
            <Reveal><LLink to="events" className="link-arrow">{t("activity.cta")}</LLink></Reveal>
          </div>
          <div role="region" aria-label={t("activity.title")} tabIndex={0} className="reel mt-10 snap-x snap-mandatory overflow-x-auto pb-6">
            <ul className="flex w-max gap-5 pl-[max(1.25rem,calc((100vw-80rem)/2+2.5rem))] pr-8">
              {data.mosaic.map((n) => (
                <li key={n.slug} className="w-[78vw] max-w-[26rem] flex-none snap-start sm:w-[26rem]">
                  <LLink to={`news/${n.slug}`} className="group relative block overflow-hidden rounded-xl no-underline">
                    <Img k={n.cover.key} alt="" sizes="26rem" className="aspect-[4/5] w-full object-cover transition-transform duration-[1400ms] ease-[var(--ease-out-expo)] group-hover:scale-[1.04]" />
                    <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-navy-deep/90 via-navy-deep/10 to-transparent" />
                    <p className="absolute inset-x-0 bottom-0 p-6 font-display text-xl font-bold leading-snug tracking-tight text-white group-hover:underline" lang={isFallback(n.title, locale) ? "en" : undefined}>{pickText(n.title, locale)}</p>
                  </LLink>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* 8. Membership: three photographed categories */}
      <section className="section">
        <div className="container-x">
          <Reveal className="grid items-end gap-8 lg:grid-cols-[1.2fr_1fr]">
            <div>
              <h2 className="h2" style={{ fontSize: "clamp(2.2rem, 4.2vw, 3.8rem)" }}>{t("membership.title")}</h2>
              <p className="lede mt-5">{t("membership:lede")}</p>
            </div>
            <div className="flex flex-wrap gap-4 lg:justify-end">
              <ButtonLink to="membership" variant="outline">{t("common:btn.exploreMembership")}</ButtonLink>
              <ButtonLink to="membership/apply" variant="red" onClick={() => track("membership_apply_click", { channel: "home" })}>{t("common:btn.applyMembership")}</ButtonLink>
            </div>
          </Reveal>
          <ul className="mt-14 grid gap-6 md:grid-cols-3">
            {data.categories.map((c, i) => (
              <Reveal as="li" key={c.slug} delay={i * 100}>
                <LLink to={`membership#${c.slug}`} className="group flex h-full flex-col overflow-hidden rounded-xl border border-line bg-white no-underline transition-shadow duration-500 hover:shadow-[0_28px_60px_-34px_rgba(11,29,48,0.45)]">
                  <div className="overflow-hidden">
                    <Still name={MEMBER_STILLS[i % MEMBER_STILLS.length]} className="aspect-[3/2] w-full object-cover transition-transform duration-[1400ms] ease-[var(--ease-out-expo)] group-hover:scale-[1.05]" sizes="(min-width: 768px) 33vw, 100vw" />
                  </div>
                  <div className="flex flex-1 flex-col p-8">
                    <h3 className="h3 !text-2xl">{pickText(c.name, locale)}</h3>
                    <p className="mt-3 flex-1 text-slate">{pickText(c.description, locale)}</p>
                    <span className="link-arrow mt-8 self-start">{t("common:btn.learnMore")}<ArrowRight size={16} aria-hidden className="arrow" /></span>
                  </div>
                </LLink>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* 9. News and events */}
      <section className="section bg-warm">
        <div className="container-x grid gap-16 lg:grid-cols-[2fr_1fr]">
          <div>
            <Reveal className="flex flex-wrap items-baseline justify-between gap-4">
              <h2 className="h2" style={{ fontSize: "clamp(2.2rem, 4.2vw, 3.8rem)" }}>{t("news.title")}</h2>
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
            <Reveal><h2 className="h2" style={{ fontSize: "clamp(2.2rem, 4.2vw, 3.8rem)" }}>{t("events.title")}</h2></Reveal>
            <Reveal delay={100} className="plate mt-10 p-7">
              <p className="font-display text-xl font-bold leading-snug tracking-tight text-navy">{t("events.empty")}</p>
              <div className="mt-6"><LLink to="events" className="link-arrow">{t("events.cta")}</LLink></div>
            </Reveal>
          </div>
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
            <div className="zoom shadow-[0_40px_80px_-40px_rgba(0,0,0,0.6)]"><Still name="flag-ph" className="aspect-[4/3] w-full object-cover" sizes="40vw" /></div>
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
