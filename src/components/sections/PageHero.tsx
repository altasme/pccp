import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { LLink } from "../../lib/locale-context";

type Crumb = { label: string; to: string };
/** eyebrow is accepted for call-site compatibility and intentionally not rendered. */
type Props = { eyebrow?: string; title: string; lede?: string; crumbs?: Crumb[]; children?: ReactNode };

/** Inner-page title band: solid navy, bold sans headline, breadcrumb. One H1 per page. */
export function PageHero({ title, lede, crumbs = [], children }: Props) {
  const { t } = useTranslation("common");
  return (
    <section className="dark-surface bg-navy text-white">
      <div className="container-x py-14 md:py-20">
        {crumbs.length > 0 && (
          <nav aria-label={t("nav.breadcrumb")} className="mb-8 text-sm text-white/75">
            <ol className="flex flex-wrap items-center gap-2">
              <li><LLink to="" className="text-white/85 no-underline hover:text-white hover:underline">{t("nav.home")}</LLink></li>
              {crumbs.map((c) => (
                <li key={c.to} className="flex items-center gap-2"><span aria-hidden className="text-white/50">/</span><LLink to={c.to} className="text-white/85 no-underline hover:text-white hover:underline">{c.label}</LLink></li>
              ))}
            </ol>
          </nav>
        )}
        <div className="hero-in max-w-3xl">
          <h1 className="display text-white" style={{ fontSize: "clamp(2.2rem, 4.6vw, 3.8rem)" }}>{title}</h1>
          {lede && <p className="lede mt-6">{lede}</p>}
          {children && <div className="mt-8 flex flex-wrap gap-4">{children}</div>}
        </div>
      </div>
    </section>
  );
}
