import { ArrowUpRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { NewsSummary } from "../../content/types";
import { formatDate } from "../../lib/format";
import { LLink, isFallback, pickText, useLocale } from "../../lib/locale-context";
import { Img } from "../ui/Img";

type Props = { item: NewsSummary; variant?: "default" | "feature"; sizes?: string; eager?: boolean };

export function NewsCard({ item, variant = "default", sizes, eager }: Props) {
  const { t } = useTranslation(["news", "common"]);
  const locale = useLocale();
  const feature = variant === "feature";
  const title = pickText(item.title, locale);
  const date = formatDate(item.eventStart ?? item.date, locale);
  const english = isFallback(item.title, locale);
  return (
    <article className={`card-lift group relative flex h-full flex-col overflow-hidden rounded-xl border border-line bg-white ${feature ? "lg:grid lg:grid-cols-[1.25fr_1fr]" : ""}`}>
      <div className={`zoom relative overflow-hidden bg-warm ${feature ? "aspect-[4/3] lg:aspect-auto lg:min-h-[26rem]" : "aspect-[16/10]"}`}>
        <Img k={item.cover.key} alt="" sizes={sizes ?? (feature ? "(min-width: 1024px) 55vw, 100vw" : "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw")} className="absolute inset-0 h-full w-full object-cover" eager={eager} />
        <span className="absolute left-4 top-4 rounded-md bg-white px-2.5 py-1 text-[0.7rem] font-bold uppercase tracking-[0.12em] text-navy">{t(`news:category.${item.category}`)}</span>
      </div>
      <div className={`flex flex-1 flex-col ${feature ? "justify-center p-7 lg:p-12" : "p-6"}`}>
        <p className="text-sm text-slate">
          <time dateTime={item.eventStart ?? item.date}>{date}</time>
          {english && <span lang="en" className="ml-3 rounded border border-line px-1.5 py-0.5 text-[0.68rem] font-semibold uppercase tracking-wider">{t("common:notice.untranslatedShort")}</span>}
        </p>
        <h3 className={`mt-3 ${feature ? "h2 !text-[clamp(1.6rem,3vw,2.5rem)]" : "h3"}`}>
          <LLink to={`news/${item.slug}`} className="text-navy no-underline after:absolute after:inset-0 after:content-[''] hover:text-red" lang={english ? "en" : undefined}>{title}</LLink>
        </h3>
        <p className="mt-3 text-slate" lang={english ? "en" : undefined}>{pickText(item.excerpt, locale)}</p>
        <p className="mt-auto inline-flex items-center gap-2 pt-5 text-sm font-semibold text-navy">{t("common:btn.readMore")}<ArrowUpRight size={16} aria-hidden className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></p>
      </div>
    </article>
  );
}
