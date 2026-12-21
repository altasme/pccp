import { ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useLoaderData } from "react-router-dom";
import { LeaderCard } from "../../components/cards/LeaderCard";
import { PageHero } from "../../components/sections/PageHero";
import { SectionHeading } from "../../components/sections/SectionHeading";
import { ButtonLink } from "../../components/ui/Button";
import { Placeholder } from "../../components/ui/Placeholder";
import { Reveal } from "../../components/ui/Reveal";
import { TranslationNotice } from "../../components/ui/TranslationNotice";
import { getAbout, getGoals, getHistory, getLeadership } from "../../content/getContent";
import type { Goal, Leader, Localized, Milestone } from "../../content/types";
import { formatDate, formatDayMonth } from "../../lib/format";
import { LLink, isFallback, pickAny, pickText, useLocale } from "../../lib/locale-context";
import { Seo } from "../../lib/seo";

const SECTION_LINKS = [
  { to: "about/mission-vision", key: "nav.missionVision" },
  { to: "about/goals", key: "nav.goals" },
  { to: "about/history", key: "nav.history" },
  { to: "about/leadership", key: "nav.leadership" },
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
      <PageHero eyebrow={t("common:nav.about")} title={t("title")} lede={t("lede")} crumbs={[{ label: t("common:nav.about"), to: "about" }]} />
      <section className="section">
        <div className="container-x grid gap-14 lg:grid-cols-[1.1fr_1fr]">
          <Reveal>
            <TranslationNotice show={isFallback(d.overview, locale)} />
            <h2 className="h2">{t("who.title")}</h2>
            <div className="prose-pccp mt-6 text-lg text-slate">{paras.map((p) => <p key={p}>{p}</p>)}</div>
            <p className="mt-6 max-w-2xl border-l-4 border-red pl-5 font-display text-xl font-bold leading-snug text-navy">{pickText(d.promise, locale)}</p>
          </Reveal>
          <div className="grid content-start gap-5">
            <Reveal delay={80} className="rounded-xl border border-line bg-warm p-8">
              <h3 className="h3">{t("serve.title")}</h3>
              <p className="mt-3 text-slate">{t("serve.body")}</p>
            </Reveal>
            <Reveal delay={160} className="rounded-xl border border-line bg-warm p-8">
              <h3 className="h3">{t("how.title")}</h3>
              <ul className="prose-pccp mt-3 text-slate">{[0, 1, 2, 3].map((i) => <li key={i}>{t(`how.items.${i}`)}</li>)}</ul>
            </Reveal>
          </div>
        </div>
      </section>
      <section className="section-tight bg-navy-deep dark-surface">
        <div className="container-x">
          <Reveal><SectionHeading title={t("explore")} as="h2" /></Reveal>
          <ul className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {SECTION_LINKS.filter((l) => (l.to.endsWith("history") ? d.hasHistory : l.to.endsWith("leadership") ? d.hasLeadership : true)).map((l, i) => (
              <Reveal as="li" key={l.to} delay={i * 80}>
                <LLink to={l.to} className="card-lift group flex h-full min-h-[8rem] items-end justify-between rounded-xl border border-white/20 p-6 text-white no-underline hover:bg-white/5">
                  <span className="font-display text-xl font-bold">{t(`common:${l.key}`)}</span>
                  <ArrowRight aria-hidden className="transition-transform duration-300 group-hover:translate-x-1" />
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
  const block = (label: string, v: Localized<string[]> | null, ph: string) => {
    const paras = pickAny(v, locale);
    return (
      <Reveal className="rounded-xl border border-line bg-white p-8 md:p-12">
        <p className="eyebrow">{label}</p>
        {paras ? (
          <div className="mt-6 space-y-5">{paras.map((p) => <p key={p} className="font-display text-2xl font-bold leading-snug text-navy md:text-[1.7rem]">{p}</p>)}</div>
        ) : (
          <Placeholder id={ph} className="mt-6" />
        )}
      </Reveal>
    );
  };
  return (
    <>
      <Seo locale={locale} title={t("seo:seo.missionVision.title")} description={t("seo:seo.missionVision.desc")} />
      <PageHero eyebrow={t("common:nav.about")} title={t("mv.title")} lede={t("mv.lede")} crumbs={[{ label: t("common:nav.about"), to: "about" }, { label: t("common:nav.missionVision"), to: "about/mission-vision" }]} />
      <section className="section bg-warm">
        <div className="container-x grid gap-6 lg:grid-cols-2">
          {block(t("mv.mission"), d.mission, "PH-03")}
          {block(t("mv.vision"), d.vision, "PH-03")}
        </div>
        <div className="container-x mt-6 text-sm text-slate">{t("mv.source")}</div>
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
      <PageHero eyebrow={t("common:nav.about")} title={t("goals.title")} lede={t("goals.lede")} crumbs={[{ label: t("common:nav.about"), to: "about" }, { label: t("common:nav.goals"), to: "about/goals" }]} />
      <section className="section">
        <div className="container-x">
          {goals.length === 0 ? <Placeholder id="PH-04" /> : (
            <ol className="grid gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-2">
              {goals.map((g, i) => (
                <Reveal as="li" key={g.id} delay={(i % 2) * 90} className="relative bg-white p-8 md:p-12">
                  <span aria-hidden className="font-display text-7xl font-extrabold leading-none tracking-tighter text-red/90">{String(i + 1).padStart(2, "0")}</span>
                  {g.title && <h2 className="h3 mt-5">{pickText(g.title, locale)}</h2>}
                  <p className="mt-5 text-xl leading-relaxed text-navy" lang={isFallback(g.body, locale) ? "en" : undefined}>{pickText(g.body, locale)}</p>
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
      <PageHero eyebrow={t("common:nav.about")} title={t("history.title")} lede={t("history.lede")} crumbs={[{ label: t("common:nav.about"), to: "about" }, { label: t("common:nav.history"), to: "about/history" }]} />
      <section className="section">
        <div className="container-x max-w-4xl">
          <TranslationNotice show={any} />
          <ol className="relative border-l-2 border-line pl-8 md:pl-14">
            {items.map((m, i) => (
              <Reveal as="li" key={m.id} delay={60} className={`relative ${i === items.length - 1 ? "" : "pb-14"}`}>
                <span aria-hidden className="absolute -left-[2.6rem] top-1.5 h-4 w-4 rounded-full border-4 border-white bg-red ring-2 ring-red md:-left-[4.1rem]" />
                <p className="font-display text-sm font-bold uppercase tracking-[0.14em] text-gold-ink">
                  {m.precision === "reported" ? t("common:date.reported", { date: formatDate(m.date, locale) }) : m.precision === "range" && m.endDate ? t("common:date.range", { start: formatDayMonth(m.date, locale), end: formatDate(m.endDate, locale) }) : formatDate(m.date, locale)}
                </p>
                <h2 className="h3 mt-2" lang={isFallback(m.title, locale) ? "en" : undefined}>{pickText(m.title, locale)}</h2>
                <p className="mt-3 max-w-2xl text-slate" lang={isFallback(m.body, locale) ? "en" : undefined}>{pickText(m.body, locale)}</p>
                {m.href && <p className="mt-4"><LLink to={m.href} className="link-arrow">{t("history.read")}</LLink></p>}
              </Reveal>
            ))}
          </ol>
          <p className="mt-14 rounded-lg border border-dashed border-slate/50 bg-warm p-5 text-sm text-slate">{t("history.note")}</p>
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
      <PageHero eyebrow={t("common:nav.about")} title={t("leadership.title")} lede={t("leadership.lede")} crumbs={[{ label: t("common:nav.about"), to: "about" }, { label: t("common:nav.leadership"), to: "about/leadership" }]} />
      <section className="section">
        <div className="container-x">
          <ul className="grid gap-14 sm:grid-cols-2 lg:grid-cols-3">
            {leaders.map((l, i) => <Reveal as="li" key={l.id} delay={i * 100} className="group"><LeaderCard leader={l} /></Reveal>)}
          </ul>
          <p className="mt-16 text-center text-sm text-slate">{t("leadership.noBio")}</p>
          <div className="mt-8 text-center"><ButtonLink to="contact" variant="outline">{t("common:btn.contactPccp")}</ButtonLink></div>
        </div>
      </section>
    </>
  );
}
