import { ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useLoaderData } from "react-router-dom";
import { LeaderCard } from "../../components/cards/LeaderCard";
import { PageHero } from "../../components/sections/PageHero";
import { Placeholder } from "../../components/ui/Placeholder";
import { Img } from "../../components/ui/Img";
import { Reveal } from "../../components/ui/Reveal";
import { TranslationNotice } from "../../components/ui/TranslationNotice";
import { getAbout, getGoals, getHistory, getLeadership } from "../../content/getContent";
import type { Goal, Leader, Localized, Milestone } from "../../content/types";
import { formatDate, formatDayMonth } from "../../lib/format";
import { LLink, isFallback, pickAny, pickText, useLocale } from "../../lib/locale-context";
import { Seo } from "../../lib/seo";

const SECTION_LINKS = [
  { to: "about/mission-vision", key: "nav.missionVision", img: "gallery/launch-welcome-address" },
  { to: "about/goals", key: "nav.goals", img: "gallery/pavilion-opening" },
  { to: "about/history", key: "nav.history", img: "gallery/launch-venue" },
  { to: "about/leadership", key: "nav.leadership", img: "gallery/launch-address" },
] as const;

/* ---------- Overview ---------- */
type AboutData = { overview: Localized<string[]>; promise: Localized; hasHistory: boolean; hasLeadership: boolean };
export async function overviewLoader(): Promise<AboutData> {
  const [a, h, l] = await Promise.all([getAbout(), getHistory(), getLeadership()]);
  return { overview: a.overview, promise: a.promise, hasHistory: h.length > 0, hasLeadership: l.length > 0 };
}
export function Overview() {
  const d = useLoaderData() as AboutData;
  const { t } = useTranslation(["about", "common", "seo"]);
  const locale = useLocale();
  const paras = pickAny(d.overview, locale) ?? [];
  return (
    <>
      <Seo locale={locale} title={t("seo:seo.about.title")} description={t("seo:seo.about.desc")} />
      <PageHero image="gallery/launch-reception" eyebrow={t("common:nav.about")} title={t("title")} lede={t("lede")} crumbs={[{ label: t("common:nav.about"), to: "about" }]} />
      <section className="section">
        <div className="container-x grid gap-14 lg:grid-cols-[1.1fr_1fr]">
          <Reveal>
            <TranslationNotice show={isFallback(d.overview, locale)} />
            <h2 className="h2">{t("who.title")}</h2>
            <div className="prose-pccp mt-6 text-lg text-slate">{paras.map((p) => <p key={p}>{p}</p>)}</div>
            <p className="mt-6 max-w-2xl font-display text-xl font-bold leading-snug tracking-tight text-navy">{pickText(d.promise, locale)}</p>
          </Reveal>
          <div className="content-start">
            <Reveal delay={40}><div className="zoom overflow-hidden rounded-md"><Img k="gallery/launch-guests" alt="" sizes="(min-width: 1024px) 45vw, 100vw" className="aspect-[4/3] w-full object-cover" /></div></Reveal>
            <Reveal delay={120}>
              <dl className="mt-10 border-t-2 border-navy">
                <div className="grid gap-2 border-b border-navy/15 py-6 sm:grid-cols-[9rem_1fr] sm:gap-6">
                  <dt className="font-display text-lg font-extrabold tracking-tight text-navy">{t("serve.title")}</dt>
                  <dd className="text-slate">{t("serve.body")}</dd>
                </div>
                <div className="grid gap-2 border-b border-navy/15 py-6 sm:grid-cols-[9rem_1fr] sm:gap-6">
                  <dt className="font-display text-lg font-extrabold tracking-tight text-navy">{t("how.title")}</dt>
                  <dd><ul className="grid gap-x-6 gap-y-2 font-semibold text-navy sm:grid-cols-2">{[0, 1, 2, 3].map((i) => <li key={i}>{t(`how.items.${i}`)}</li>)}</ul></dd>
                </div>
              </dl>
            </Reveal>
          </div>
        </div>
      </section>
      <section className="section bg-warm">
        <div className="container-x">
          <Reveal><h2 className="h2" style={{ fontSize: "clamp(1.9rem, 3.2vw, 2.8rem)" }}>{t("explore")}</h2></Reveal>
          <ul className="mt-12 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {SECTION_LINKS.filter((l) => (l.to.endsWith("history") ? d.hasHistory : l.to.endsWith("leadership") ? d.hasLeadership : true)).map((l, i) => (
              <Reveal as="li" key={l.to} delay={i * 80}>
                <LLink to={l.to} className="group block no-underline">
                  <div className="overflow-hidden rounded-md"><Img k={l.img} alt="" sizes="(min-width: 1024px) 22vw, (min-width: 640px) 45vw, 100vw" className="aspect-[4/3] w-full object-cover transition-transform duration-700 group-hover:scale-[1.05]" /></div>
                  <span className="mt-5 flex items-center justify-between gap-4 border-b border-navy/20 pb-4 font-display text-2xl font-extrabold tracking-[-0.02em] text-navy">
                    {t(`common:${l.key}`)}
                    <ArrowRight aria-hidden size={22} className="flex-none text-navy/50 transition-all duration-300 group-hover:translate-x-1 group-hover:text-red" />
                  </span>
                </LLink>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}

/* ---------- Mission and vision ---------- */
type MVData = { mission: Localized<string[]> | null; vision: Localized<string[]> | null };
export async function mvLoader(): Promise<MVData> {
  const a = await getAbout();
  return { mission: a.mission, vision: a.vision };
}
export function MissionVision() {
  const d = useLoaderData() as MVData;
  const { t } = useTranslation(["about", "common", "seo"]);
  const locale = useLocale();
  const mission = pickAny(d.mission, locale);
  const vision = pickAny(d.vision, locale);
  return (
    <>
      <Seo locale={locale} title={t("seo:seo.missionVision.title")} description={t("seo:seo.missionVision.desc")} />
      <PageHero image="gallery/launch-welcome-address" eyebrow={t("common:nav.about")} title={t("mv.title")} lede={t("mv.lede")} crumbs={[{ label: t("common:nav.about"), to: "about" }, { label: t("common:nav.missionVision"), to: "about/mission-vision" }]} />
      <section className="section">
        <div className="container-x grid gap-10 lg:grid-cols-12 lg:gap-8">
          <Reveal className="lg:col-span-4">
            <h2 className="h2" style={{ fontSize: "clamp(2rem, 3.4vw, 3rem)" }}>{t("mv.mission")}</h2>
            <p className="mt-4 text-sm text-slate">{t("mv.source")}</p>
          </Reveal>
          {mission ? (
            <ol className="border-t-2 border-navy lg:col-span-8">
              {mission.map((p, i) => (
                <Reveal as="li" key={p} delay={i * 100} className="grid grid-cols-[3rem_1fr] gap-4 border-b border-navy/20 py-8 md:grid-cols-[4rem_1fr] md:py-10">
                  <span className="pt-2 font-display text-lg font-bold tabular-nums text-red">{String(i + 1).padStart(2, "0")}</span>
                  <p className="font-display text-[clamp(1.6rem,3vw,2.6rem)] font-extrabold leading-[1.12] tracking-[-0.03em] text-navy">{p}</p>
                </Reveal>
              ))}
            </ol>
          ) : <div className="lg:col-span-8"><Placeholder id="PH-03" /></div>}
        </div>
      </section>
      <section className="section-tight bg-warm">
        <div className="container-x grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-8">
          <Reveal className="lg:col-span-4"><h2 className="h2" style={{ fontSize: "clamp(2rem, 3.4vw, 3rem)" }}>{t("mv.vision")}</h2></Reveal>
          <Reveal delay={100} className="lg:col-span-8">
            {vision ? <div className="space-y-6">{vision.map((p) => <p key={p} className="font-display text-[clamp(1.5rem,2.6vw,2.2rem)] font-bold leading-snug tracking-tight text-navy">{p}</p>)}</div> : <Placeholder id="PH-03" />}
          </Reveal>
        </div>
      </section>
    </>
  );
}

/* ---------- Goals ---------- */
export async function goalsLoader(): Promise<Goal[]> { return getGoals(); }
export function Goals() {
  const goals = useLoaderData() as Goal[];
  const { t } = useTranslation(["about", "common", "seo"]);
  const locale = useLocale();
  return (
    <>
      <Seo locale={locale} title={t("seo:seo.goals.title")} description={t("seo:seo.goals.desc")} />
      <PageHero image="gallery/pavilion-opening" eyebrow={t("common:nav.about")} title={t("goals.title")} lede={t("goals.lede")} crumbs={[{ label: t("common:nav.about"), to: "about" }, { label: t("common:nav.goals"), to: "about/goals" }]} />
      <section className="section">
        <div className="container-x">
          {goals.length === 0 ? <Placeholder id="PH-04" /> : (
            <ol className="grid border-t-2 border-navy md:grid-cols-2 md:gap-x-16">
              {goals.map((g, i) => (
                <Reveal as="li" key={g.id} delay={(i % 2) * 90} className="grid grid-cols-[3rem_1fr] gap-4 border-b border-navy/20 py-9 md:py-12">
                  <span className="pt-1.5 font-display text-lg font-bold tabular-nums text-red">{String(i + 1).padStart(2, "0")}</span>
                  <div>
                    {g.title && <h2 className="h3">{pickText(g.title, locale)}</h2>}
                    <p className="font-display text-[clamp(1.35rem,2.2vw,1.85rem)] font-bold leading-snug tracking-[-0.02em] text-navy" lang={isFallback(g.body, locale) ? "en" : undefined}>{pickText(g.body, locale)}</p>
                  </div>
                </Reveal>
              ))}
            </ol>
          )}
        </div>
      </section>
    </>
  );
}

/* ---------- History ---------- */
export async function historyLoader(): Promise<Milestone[]> { return getHistory(); }
export function History() {
  const items = useLoaderData() as Milestone[];
  const { t } = useTranslation(["about", "common", "seo"]);
  const locale = useLocale();
  const any = items.some((m) => isFallback(m.title, locale));
  return (
    <>
      <Seo locale={locale} title={t("seo:seo.history.title")} description={t("seo:seo.history.desc")} />
      <PageHero image="gallery/launch-venue" eyebrow={t("common:nav.about")} title={t("history.title")} lede={t("history.lede")} crumbs={[{ label: t("common:nav.about"), to: "about" }, { label: t("common:nav.history"), to: "about/history" }]} />
      <section className="section">
        <div className="container-x grid gap-14 lg:grid-cols-[1.3fr_1fr] lg:gap-20">
          <div>
          <TranslationNotice show={any} />
          <ol className="relative border-l border-navy/40 pl-8 md:pl-14">
            {items.map((m, i) => (
              <Reveal as="li" key={m.id} delay={60} className={`relative ${i === items.length - 1 ? "" : "pb-14"}`}>
                <span aria-hidden className="absolute -left-[2.4rem] top-2 h-2.5 w-2.5 rounded-full bg-navy md:-left-[3.9rem]" />
                <p className="label">
                  {m.precision === "reported" ? t("common:date.reported", { date: formatDate(m.date, locale) }) : m.precision === "range" && m.endDate ? t("common:date.range", { start: formatDayMonth(m.date, locale), end: formatDate(m.endDate, locale) }) : formatDate(m.date, locale)}
                </p>
                <h2 className="h3 mt-2" lang={isFallback(m.title, locale) ? "en" : undefined}>{pickText(m.title, locale)}</h2>
                <p className="mt-3 max-w-2xl text-slate" lang={isFallback(m.body, locale) ? "en" : undefined}>{pickText(m.body, locale)}</p>
                {m.href && <p className="mt-4"><LLink to={m.href} className="link-arrow">{t("history.read")}</LLink></p>}
              </Reveal>
            ))}
          </ol>
          <p className="mt-14 border-t border-line pt-5 text-sm text-slate">{t("history.note")}</p>
          </div>
          <div className="hidden lg:block"><div className="zoom sticky top-32"><Img k="news/president-nawrockis-historic-visit-to-the-philippines-a-proud-moment-for-pccp/03" alt="" sizes="40vw" className="aspect-[4/5] w-full object-cover" /></div></div>
        </div>
      </section>
    </>
  );
}

/* ---------- Leadership ---------- */
export async function leadershipLoader(): Promise<Leader[]> { return getLeadership(); }
export function Leadership() {
  const leaders = useLoaderData() as Leader[];
  const { t } = useTranslation(["about", "common", "seo"]);
  const locale = useLocale();
  return (
    <>
      <Seo locale={locale} title={t("seo:seo.leadership.title")} description={t("seo:seo.leadership.desc")} />
      <PageHero image="gallery/launch-address" eyebrow={t("common:nav.about")} title={t("leadership.title")} lede={t("leadership.lede")} crumbs={[{ label: t("common:nav.about"), to: "about" }, { label: t("common:nav.leadership"), to: "about/leadership" }]} />
      <section className="section">
        <div className="container-x">
          <ul className="grid gap-14 sm:grid-cols-2 lg:grid-cols-3">
            {leaders.map((l, i) => <Reveal as="li" key={l.id} delay={i * 100} className="group"><LeaderCard leader={l} /></Reveal>)}
          </ul>
          <p className="mt-16 text-center text-sm text-slate">{t("leadership.noBio")}</p>
        </div>
      </section>
    </>
  );
}
