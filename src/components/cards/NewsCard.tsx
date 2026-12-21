import { useTranslation } from "react-i18next";
import type { NewsSummary } from "../../content/types";
import { formatDate } from "../../lib/format";
import { LLink, isFallback, pickText, useLocale } from "../../lib/locale-context";
import { Img } from "../ui/Img";

type Props = { item: NewsSummary; variant?: "default" | "feature"; sizes?: string; eager?: boolean };

/** A dispatch: framed photograph, dateline, serif headline. The whole card is one link. */
export function NewsCard({ item, variant = "default", sizes, eager }: Props) {
  const { t } = useTranslation(["news", "common"]);
  const locale = useLocale();
  const feature = variant === "feature";
  const title = pickText(item.title, locale);
  const date = formatDate(item.eventStart ?? item.date, locale);
  const english = isFallback(item.title, locale);
  return (
    <article className={`group relative flex h-full flex-col ${feature ? "lg:grid lg:grid-cols-[1.25fr_1fr] lg:gap-10" : ""}`}>
      <div className="plate-mat zoom overflow-hidden">
        <Img k={item.cover.key} alt="" sizes={sizes ?? (feature ? "(min-width: 1024px) 55vw, 100vw" : "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw")} className={`w-full object-cover ${feature ? "aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[22rem]" : "aspect-[16/10]"}`} eager={eager} />
      </div>
      <div className={`flex flex-1 flex-col ${feature ? "justify-center pt-6 lg:pt-0" : "pt-5"}`}>
        <p className="label flex flex-wrap items-center gap-x-3 gap-y-1">
          <time dateTime={item.eventStart ?? item.date}>{date}</time>
          <span aria-hidden className="text-navy/40">|</span>
          <span>{t(`news:category.${item.category}`)}</span>
          {english && <span lang="en" className="border border-line px-1.5 py-0.5 text-[0.65rem] text-slate">{t("common:notice.untranslatedShort")}</span>}
        </p>
        <h3 className={`mt-3 ${feature ? "h2 !text-[clamp(1.7rem,3vw,2.6rem)]" : "h3"}`}>
          <LLink to={`news/${item.slug}`} className="text-navy no-underline after:absolute after:inset-0 after:content-[''] group-hover:underline" lang={english ? "en" : undefined}>{title}</LLink>
        </h3>
        <p className="mt-3 text-slate" lang={english ? "en" : undefined}>{pickText(item.excerpt, locale)}</p>
        <p className="link-arrow mt-auto self-start !mt-5">{t("common:btn.readMore")}</p>
      </div>
    </article>
  );
}
