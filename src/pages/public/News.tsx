import { Search } from "lucide-react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLoaderData, useSearchParams } from "react-router-dom";
import { Gallery } from "../../components/cards/Gallery";
import { NewsCard } from "../../components/cards/NewsCard";
import { PageHero } from "../../components/sections/PageHero";
import { ButtonLink } from "../../components/ui/Button";
import { Img } from "../../components/ui/Img";
import { Reveal } from "../../components/ui/Reveal";
import { TranslationNotice } from "../../components/ui/TranslationNotice";
import { getNewsItem, getNewsList } from "../../content/getContent";
import { ORG } from "../../content/site";
import type { NewsCategory, NewsItem, NewsSummary } from "../../content/types";
import { formatDate } from "../../lib/format";
import { LLink, isFallback, pickAny, pickText, useLocale } from "../../lib/locale-context";
import { abs, Seo } from "../../lib/seo";
import { imageSrc, slotImage } from "../../lib/image";

const PAGE_SIZE = 6;
export async function listLoader(): Promise<NewsSummary[]> { return getNewsList(); }

export function NewsList() {
  const all = useLoaderData() as NewsSummary[];
  const { t } = useTranslation(["news", "common", "seo"]);
  const locale = useLocale();
  const [params, setParams] = useSearchParams();
  const categories = useMemo(() => Array.from(new Set(all.map((n) => n.category))) as NewsCategory[], [all]);
  const cat = params.get("category") as NewsCategory | null;
  const q = (params.get("q") ?? "").trim().toLowerCase();
  const page = Math.max(1, Number(params.get("page") ?? 1) || 1);
  const filtered = all.filter((n) => (!cat || n.category === cat) && (!q || n.searchText.includes(q)));
  const first = !cat && !q && page === 1;
  const feature = first ? filtered[0] : null;
  const rest = feature ? filtered.slice(1) : filtered;
  const pages = Math.max(1, Math.ceil(rest.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const slice = rest.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const set = (next: Record<string, string | null>) => {
    const n = new URLSearchParams(params);
    for (const [k, v] of Object.entries(next)) { if (v) n.set(k, v); else n.delete(k); }
    if (!("page" in next)) n.delete("page");
    setParams(n, { replace: true });
  };
  const chip = (on: boolean) => `inline-flex min-h-[2.75rem] items-center rounded-full border px-5 text-sm font-semibold transition-colors ${on ? "border-navy bg-navy text-white" : "border-line bg-white text-navy hover:border-navy"}`;
  const pageLink = (p: number) => { const n = new URLSearchParams(params); if (p > 1) n.set("page", String(p)); else n.delete("page"); const s = n.toString(); return s ? `?${s}` : "?"; };
  return (
    <>
      <Seo locale={locale} title={t("seo:seo.news.title")} description={t("seo:seo.news.desc")} />
      <PageHero image={slotImage("news.hero")} eyebrow={t("common:nav.news")} title={t("title")} lede={t("lede")} crumbs={[{ label: t("common:nav.news"), to: "news" }]} />
      <section className="section">
        <div className="container-x">
          {all.length === 0 ? <p className="text-lg text-slate">{t("empty")}</p> : (
            <>
              <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                <div role="group" aria-label={t("filter.label")} className="flex flex-wrap gap-2">
                  <button type="button" className={chip(!cat)} aria-pressed={!cat} onClick={() => set({ category: null })}>{t("filter.all")}</button>
                  {categories.map((c) => <button key={c} type="button" className={chip(cat === c)} aria-pressed={cat === c} onClick={() => set({ category: c })}>{t(`category.${c}`)}</button>)}
                </div>
                <form role="search" onSubmit={(e) => e.preventDefault()} className="relative w-full lg:max-w-sm">
                  <label htmlFor="news-q" className="sr-only">{t("search.label")}</label>
                  <Search size={18} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate" />
                  <input id="news-q" type="search" defaultValue={params.get("q") ?? ""} onChange={(e) => set({ q: e.target.value || null })} placeholder={t("search.placeholder")} className="h-12 w-full  border-2 border-line bg-white pl-11 pr-4 text-navy placeholder:text-slate/70" />
                </form>
              </div>
              <TranslationNotice show={filtered.length > 0} />
              <h2 className="sr-only">{t("listHeading")}</h2>
              <p className="mt-6 text-sm text-slate" aria-live="polite">{t("results", { count: filtered.length })}</p>
              {feature && <Reveal className="mt-6"><NewsCard item={feature} variant="feature" eager /></Reveal>}
              {slice.length === 0 && !feature ? <p className="mt-10 text-lg text-slate">{t("noResults")}</p> : (
                <ul className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {slice.map((n, i) => <Reveal as="li" key={n.slug} delay={(i % 3) * 80}><NewsCard item={n} /></Reveal>)}
                </ul>
              )}
              {pages > 1 && (
                <nav aria-label={t("pagination")} className="mt-12 flex flex-wrap items-center justify-center gap-2">
                  {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
                    <a key={p} href={pageLink(p)} onClick={(e) => { e.preventDefault(); set({ page: p > 1 ? String(p) : null }); }} aria-current={p === current ? "page" : undefined} className={`inline-flex h-12 min-w-[3rem] items-center justify-center  border-2 px-3 font-semibold no-underline ${p === current ? "border-navy bg-navy text-white" : "border-line text-navy hover:border-navy"}`}>{p}</a>
                  ))}
                </nav>
              )}
            </>
          )}
        </div>
      </section>
    </>
  );
}

/* ---------- Article ---------- */
type ArticleData = { item: NewsItem; more: NewsSummary[] };
export async function articleLoader({ params }: { params: { slug?: string } }): Promise<ArticleData> {
  const item = await getNewsItem(params.slug ?? "");
  if (!item) throw new Response("Not found", { status: 404 });
  const more = (await getNewsList()).filter((n) => n.slug !== item.slug).slice(0, 3);
  return { item, more };
}

export function Article() {
  const { item, more } = useLoaderData() as ArticleData;
  const { t } = useTranslation(["news", "common"]);
  const locale = useLocale();
  const title = pickText(item.title, locale);
  const blocks = pickAny(item.body, locale) ?? [];
  const english = isFallback(item.body, locale);
  const hero = item.images[0];
  const desc = pickText(item.excerpt, locale);
  const og = item.origin === "admin" && item.images[0] ? imageSrc(item.images[0].key, 1600) : `/og/news/${item.slug}.jpg`;
  const ld = {
    "@context": "https://schema.org", "@type": "Article", headline: title, datePublished: item.date, inLanguage: locale === "pl" && !english ? "pl-PL" : "en",
    image: [abs(og)], author: { "@type": "Organization", name: ORG.name }, publisher: { "@type": "Organization", name: ORG.name, logo: { "@type": "ImageObject", url: abs("/brand/pccp-logo.png") } },
    mainEntityOfPage: abs(`/${english ? "en" : locale}/news/${item.slug}/`),
  };
  return (
    <>
      <Seo locale={locale} title={title} description={desc} image={og} ogType="article" published={item.date} jsonLd={[ld]} canonicalLocale={english ? "en" : undefined} alternates={!isFallback(item.body, "pl")} />
      <section className="dark-surface relative isolate overflow-hidden bg-navy-deep text-white">
        <div className="container-x relative grid items-center gap-10 py-14 lg:grid-cols-[1.1fr_1fr] lg:py-20">
          <div className="hero-in">
            <nav aria-label={t("common:nav.breadcrumb")} className="mb-6 text-sm text-white/70">
              <ol className="flex flex-wrap gap-2"><li><LLink to="news" className="text-white/80 no-underline hover:underline">{t("common:nav.news")}</LLink></li><li aria-hidden>/</li><li>{t(`category.${item.category}`)}</li></ol>
            </nav>
            <h1 className="display text-white" style={{ fontSize: "clamp(1.9rem, 4vw, 3.3rem)" }} lang={english ? "en" : undefined}>{title}</h1>
            <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-3 text-sm text-white/80">
              <div><dt className="label">{t("article.published")}</dt><dd><time dateTime={item.date}>{formatDate(item.date, locale)}</time></dd></div>
              {item.eventStart && <div><dt className="label">{t("article.eventDate")}</dt><dd>{item.eventEnd ? t("common:date.range", { start: formatDate(item.eventStart, locale, "medium"), end: formatDate(item.eventEnd, locale, "medium") }) : formatDate(item.eventStart, locale)}</dd></div>}
              {item.location && <div><dt className="label">{t("article.location")}</dt><dd>{item.location}</dd></div>}
            </dl>
          </div>
          <div className="bg-paper p-2"><Img k={hero.key} alt={pickText(hero.alt, locale)} sizes="(min-width: 1024px) 45vw, 100vw" eager className="aspect-[4/3] w-full object-cover" /></div>
        </div>
      </section>
      <article className="section">
        <div className="container-x max-w-3xl">
          <TranslationNotice show={english} />
          <div className="prose-pccp text-lg text-navy/90" lang={english ? "en" : undefined}>
            {blocks.map((b, i) => b.type === "p" ? <p key={i}>{b.text}</p> : <ul key={i}>{b.items.map((li) => <li key={li}>{li}</li>)}</ul>)}
          </div>
          {item.images.length > 1 && (
            <div className="mt-14">
              <h2 className="h3 mb-6">{t("article.gallery")}</h2>
              <Gallery images={item.images} />
            </div>
          )}
          <p className="mt-12 border-t border-line pt-6 text-sm text-slate">{t("article.share")}</p>
          <div className="mt-6"><ButtonLink to="news" variant="outline">{t("article.back")}</ButtonLink></div>
        </div>
      </article>
      <section className="section-tight bg-warm">
        <div className="container-x">
          <h2 className="h2 !text-[clamp(1.6rem,3vw,2.4rem)]">{t("article.more")}</h2>
          <ul className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">{more.map((n) => <li key={n.slug}><NewsCard item={n} /></li>)}</ul>
        </div>
      </section>
    </>
  );
}
