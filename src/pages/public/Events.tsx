import { CalendarDays, Images, MapPin } from "lucide-react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLoaderData, useSearchParams } from "react-router-dom";
import { PageHero } from "../../components/sections/PageHero";
import { Img } from "../../components/ui/Img";
import { Reveal } from "../../components/ui/Reveal";
import { TranslationNotice } from "../../components/ui/TranslationNotice";
import { activityTypeOf, getActivities } from "../../content/getContent";
import type { ActivityType, NewsSummary } from "../../content/types";
import { formatDate } from "../../lib/format";
import { LLink, isFallback, pickText, useLocale } from "../../lib/locale-context";
import { Seo } from "../../lib/seo";

type Data = { upcoming: NewsSummary[]; past: NewsSummary[] };
export async function loader(): Promise<Data> { return getActivities(); }

const TYPE_ORDER: ActivityType[] = ["delegation", "conference", "networking", "business_forum", "other"];

function EventRow({ n }: { n: NewsSummary }) {
  const { t } = useTranslation(["events", "common", "news"]);
  const locale = useLocale();
  const start = n.eventStart ?? n.date;
  const when = n.eventEnd ? t("common:date.range", { start: formatDate(start, locale, "medium"), end: formatDate(n.eventEnd, locale, "medium") }) : formatDate(start, locale);
  const english = isFallback(n.title, locale);
  return (
    <article className="card-lift group relative grid gap-5 rounded-xl border border-line bg-white p-4 sm:grid-cols-[14rem_1fr] sm:p-5 md:grid-cols-[18rem_1fr]">
      <div className="zoom relative aspect-[16/10] overflow-hidden rounded-lg bg-warm sm:aspect-auto sm:min-h-[10rem]">
        <Img k={n.cover.key} alt="" sizes="(min-width: 768px) 18rem, 14rem" prefer={480} className="absolute inset-0 h-full w-full object-cover" />
      </div>
      <div className="flex flex-col justify-center py-1 sm:pr-4">
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate">
          <span className="inline-flex items-center gap-1.5"><CalendarDays size={15} aria-hidden /><time dateTime={start}>{n.eventStart ? when : t("common:date.posted", { date: when })}</time></span>
          {n.location && <span className="inline-flex items-center gap-1.5"><MapPin size={15} aria-hidden />{n.location}</span>}
          {n.photoCount > 1 && <span className="inline-flex items-center gap-1.5"><Images size={15} aria-hidden />{t("photos", { count: n.photoCount })}</span>}
        </p>
        <h3 className="h3 mt-2">
          <LLink to={`news/${n.slug}`} lang={english ? "en" : undefined} className="text-navy no-underline after:absolute after:inset-0 after:content-[''] hover:text-red">{pickText(n.title, locale)}</LLink>
        </h3>
        <p className="mt-2 line-clamp-2 text-slate" lang={english ? "en" : undefined}>{pickText(n.excerpt, locale)}</p>
      </div>
    </article>
  );
}

export function Events() {
  const { upcoming, past } = useLoaderData() as Data;
  const { t } = useTranslation(["events", "common", "seo"]);
  const locale = useLocale();
  const [params, setParams] = useSearchParams();
  const present = TYPE_ORDER.filter((ty) => [...upcoming, ...past].some((n) => activityTypeOf(n) === ty));
  const active = (params.get("type") as ActivityType | null) ?? null;
  const filter = active && present.includes(active) ? active : null;
  const shown = useMemo(() => (filter ? past.filter((n) => activityTypeOf(n) === filter) : past), [past, filter]);
  const chip = (on: boolean) => `inline-flex min-h-[2.75rem] items-center rounded-full border-2 px-5 text-sm font-semibold transition-colors ${on ? "border-navy bg-navy text-white" : "border-line bg-white text-navy hover:border-navy"}`;
  return (
    <>
      <Seo locale={locale} title={t("seo:seo.events.title")} description={t("seo:seo.events.desc")} />
      <PageHero eyebrow={t("common:nav.events")} title={t("title")} lede={t("lede")} crumbs={[{ label: t("common:nav.events"), to: "events" }]} />
      <section className="section" aria-labelledby="upcoming">
        <div className="container-x">
          <h2 id="upcoming" className="h2 !text-[clamp(1.6rem,3vw,2.4rem)]">{t("upcoming")}</h2>
          {upcoming.length ? (
            <div className="mt-8 grid gap-5">{upcoming.map((n) => <EventRow key={n.slug} n={n} />)}</div>
          ) : (
            <div className="mt-8 flex items-center gap-4 rounded-xl border border-dashed border-slate/50 bg-warm p-8 text-lg text-navy"><CalendarDays aria-hidden className="flex-none" />{t("upcomingEmpty")}</div>
          )}
        </div>
      </section>
      <section className="section-tight bg-warm" aria-labelledby="past">
        <div className="container-x">
          <h2 id="past" className="h2 !text-[clamp(1.6rem,3vw,2.4rem)]">{t("past")}</h2>
          <div role="group" aria-label={t("filter.label")} className="mt-6 flex flex-wrap gap-2">
            <button type="button" className={chip(!filter)} aria-pressed={!filter} onClick={() => setParams({}, { replace: true })}>{t("filter.all")}</button>
            {present.map((ty) => <button key={ty} type="button" className={chip(filter === ty)} aria-pressed={filter === ty} onClick={() => setParams({ type: ty }, { replace: true })}>{t(`filter.${ty}`)}</button>)}
          </div>
          <div className="mt-8"><TranslationNotice show={shown.some((n) => isFallback(n.title, locale))} /></div>
          <div className="grid gap-5" aria-live="polite">
            {shown.length ? shown.map((n, i) => <Reveal key={n.slug} delay={Math.min(i, 3) * 60}><EventRow n={n} /></Reveal>) : <p className="text-slate">{t("noMatches")}</p>}
          </div>
        </div>
      </section>
    </>
  );
}
