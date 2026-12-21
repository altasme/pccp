import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { LLink } from "../../lib/locale-context";
import { GuillocheBand, Rosette } from "../ui/Guilloche";

type Crumb = { label: string; to: string };
/** eyebrow is accepted for call-site compatibility and intentionally not rendered. */
type Props = { eyebrow?: string; title: string; lede?: string; crumbs?: Crumb[]; children?: ReactNode };

/** Inner-page title plate: deep navy, an engraved rosette cropped at the edge, a guilloche band as the foot. One H1 per page. */
export function PageHero({ title, lede, crumbs = [], children }: Props) {
  const { t } = useTranslation("common");
  return (
    <section className="dark-surface relative isolate overflow-hidden bg-navy-deep text-white">
      <Rosette size={760} lobes={14} layers={30} strokeWidth={0.35} className="pointer-events-none absolute -right-48 top-1/2 hidden -translate-y-1/2 text-gold opacity-[0.22] md:block" />
      <div className="container-x relative py-16 md:py-24">
        {crumbs.length > 0 && (
          <nav aria-label={t("nav.breadcrumb")} className="mb-10 text-sm text-white/75">
            <ol className="flex flex-wrap items-center gap-2">
              <li><LLink to="" className="text-white/85 no-underline hover:text-white hover:underline">{t("nav.home")}</LLink></li>
              {crumbs.map((c) => (
                <li key={c.to} className="flex items-center gap-2"><span aria-hidden className="text-gold">/</span><LLink to={c.to} className="text-white/85 no-underline hover:text-white hover:underline">{c.label}</LLink></li>
              ))}
            </ol>
          </nav>
        )}
        <div className="hero-in max-w-3xl">
          <h1 className="display text-white" style={{ fontSize: "clamp(2.4rem, 5vw, 4.2rem)" }}>{title}</h1>
          {lede && <p className="lede mt-7">{lede}</p>}
          {children && <div className="mt-9 flex flex-wrap gap-4">{children}</div>}
        </div>
      </div>
      <GuillocheBand height={26} className="relative block text-gold/50" />
    </section>
  );
}
