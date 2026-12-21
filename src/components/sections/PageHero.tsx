import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { MAP } from "../../content/map-data";
import { LLink } from "../../lib/locale-context";

type Crumb = { label: string; to: string };
type Props = { eyebrow?: string; title: string; lede?: string; crumbs?: Crumb[]; children?: ReactNode };

/** Inner-page hero: deep navy, faint graticule and a crop of the dotted map. One H1 per page. */
export function PageHero({ eyebrow, title, lede, crumbs = [], children }: Props) {
  const { t } = useTranslation("common");
  return (
    <section className="dark-surface relative isolate overflow-hidden bg-navy-deep text-white">
      <div aria-hidden className="graticule absolute inset-0 opacity-70" />
      <img aria-hidden alt="" src="/assets/map-dots.svg" width={MAP.w} height={MAP.h} className="absolute -right-24 top-1/2 hidden h-[130%] w-auto max-w-none -translate-y-1/2 opacity-30 md:block" />
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(90deg,#0b1d30_30%,rgba(11,29,48,0.55)_100%)]" />
      <div className="container-x relative py-16 md:py-24">
        {crumbs.length > 0 && (
          <nav aria-label={t("nav.breadcrumb")} className="mb-8 text-sm text-white/70">
            <ol className="flex flex-wrap items-center gap-2">
              <li><LLink to="" className="text-white/80 no-underline hover:text-white hover:underline">{t("nav.home")}</LLink></li>
              {crumbs.map((c) => (
                <li key={c.to} className="flex items-center gap-2"><span aria-hidden>/</span><LLink to={c.to} className="text-white/80 no-underline hover:text-white hover:underline">{c.label}</LLink></li>
              ))}
            </ol>
          </nav>
        )}
        <div className="hero-in max-w-3xl">
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          <h1 className="display mt-5 text-white" style={{ fontSize: "clamp(2.25rem, 5.2vw, 4.2rem)" }}>{title}</h1>
          {lede && <p className="lede mt-6">{lede}</p>}
          {children && <div className="mt-8 flex flex-wrap gap-4">{children}</div>}
        </div>
      </div>
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-1 bg-red" />
    </section>
  );
}
