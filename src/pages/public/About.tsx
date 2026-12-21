import { ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useLoaderData } from "react-router-dom";
import { LeaderCard } from "../../components/cards/LeaderCard";
import { PageHero } from "../../components/sections/PageHero";
import { SectionHeading } from "../../components/sections/SectionHeading";
import { ButtonLink } from "../../components/ui/Button";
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
      <PageHero image="gallery/launch-reception" eyebrow={t("common:nav.about")} title={t("title")} lede={t("lede")} crumbs={[{ label: t("common:nav.about"), to: "about" }]} />
      <section className="section">
        <div className="container-x grid gap-14 lg:grid-cols-[1.1fr_1fr]">
          <Reveal>
            <TranslationNotice show={isFallback(d.overview, locale)} />
            <h2 className="h2">{t("who.title")}</h2>
            <div className="prose-pccp mt-6 text-lg text-slate">{paras.map((p) => <p key={p}>{p}</p>)}</div>
            <p className="mt-6 max-w-2xl font-display text-xl font-bold leading-snug tracking-tight text-navy">{pickText(d.promise, locale)}</p>
          </Reveal>
          <div className="grid content-start gap-5">
            <Reveal delay={40}><div className="zoom"><Img k="news/celebrating-the-launch-of-the-polish-chamber-of-commerce-in-the-philippines-pccp/05" alt="" sizes="(min-width: 1024px) 45vw, 100vw" className="aspect-[16/10] w-full object-cover" /></div></Reveal>
            <Reveal delay={80} className="rounded-xl bg-warm p-8">
              <h3 className="h3">{t("serve.title")}</h3>
              <p className="mt-3 text-slate">{t("serve.body")}</p>
            </Reveal>
            <Reveal delay={160} className="rounded-xl bg-warm p-8">
              <h3 className="h3">{t("how.title")}</h3>
              <ul className="prose-pccp mt-3 text-slate">{[0, 1, 2, 3].map((i) => <li key={i}>{t(`how.items.${i}`)}</li>)}</ul>
            </Reveal>
          </div>
        </div>
      </section>
      <section className="section-tight bg-navy-deep dark-surface">
        <div className="container-x">
          <Reveal><SectionHeading title={t("explore")} as="h2" /></Reveal>
          <ul className="mt-10 border-t border-white/25">
            {SECTION_LINKS.filter((l) => (l.to.endsWith("history") ? d.hasHistory : l.to.endsWith("leadership") ? d.hasLeadership : true)).map((l) => (
              <li key={l.to} className="border-b border-white/15">
                <LLink to={l.to} className="group flex items-center justify-between gap-6 py-6 text-white no-underline md:py-7">
                  <span className="font-display text-[clamp(1.6rem,3.2vw,2.6rem)] font-extrabold tracking-[-0.03em] transition-transform duration-500 group-hover:translate-x-2">{t(`common:${l.key}`)}</span>
                  <ArrowRight aria-hidden size={26} className="flex-none text-white/60 transition-all duration-300 group-hover:translate-x-1 group-hover:text-white" />
                </LLink>
              </li>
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
  const block = (label: string, v: Localized<string[]> | null, ph: string, feature: boolean) => {
    const paras = pickAny(v, locale);
    return (
      <Reveal className={feature ? "dark-surface relative overflow-hidden rounded-xl bg-navy p-8 text-white md:p-14" : "plate self-start p-8 md:p-10"}>
        {feature && <div aria-hidden className="grain grain-static" />}
        <div className="relative">
          <p className={feature ? "text-sm font-semibold text-white/75" : "label"}>{label}</p>
          {paras ? (
            <div className="mt-8 space-y-8">{paras.map((p) => <p key={p} className={feature ? "font-display text-[clamp(1.7rem,3.2vw,2.8rem)] font-extrabold leading-[1.12] tracking-[-0.03em]" : "font-display text-2xl font-bold leading-snug tracking-tight text-navy"}>{p}</p>)}</div>
          ) : (
            <Placeholder id={ph} className="mt-6" />
          )}
        </div>
      </Reveal>
    );
  };
  return (
    <>
      <Seo locale={locale} title={t("seo:seo.missionVision.title")} description={t("seo:seo.missionVision.desc")} />
      <PageHero image="gallery/launch-welcome-address" eyebrow={t("common:nav.about")} title={t("mv.title")} lede={t("mv.lede")} crumbs={[{ label: t("common:nav.about"), to: "about" }, { label: t("common:nav.missionVision"), to: "about/mission-vision" }]} />
      <section className="section bg-warm">
        <div className="container-x grid gap-6 lg:grid-cols-[1.7fr_1fr]">
          {block(t("mv.mission"), d.mission, "PH-03", true)}
          {block(t("mv.vision"), d.vision, "PH-03", false)}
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
      <PageHero image="gallery/pavilion-opening" eyebrow={t("common:nav.about")} title={t("goals.title")} lede={t("goals.lede")} crumbs={[{ label: t("common:nav.about"), to: "about" }, { label: t("common:nav.goals"), to: "about/goals" }]} />
      <section className="section">
        <div className="container-x">
          {goals.length === 0 ? <Placeholder id="PH-04" /> : (
            <ol className="grid gap-x-16 border-t border-line md:grid-cols-2">
              {goals.map((g, i) => (
                <Reveal as="li" key={g.id} delay={(i % 2) * 90} className="relative border-b border-line py-10">
                  {g.title && <h2 className="h3">{pickText(g.title, locale)}</h2>}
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
          <div className="mt-8 text-center"><ButtonLink to="contact" variant="outline">{t("common:btn.contactPccp")}</ButtonLink></div>
        </div>
      </section>
    </>
  );
}
