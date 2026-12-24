import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { LLink } from "../../lib/locale-context";
import { Img } from "../ui/Img";
import { RiseWords } from "../ui/RiseWords";

type Crumb = { label: string; to: string };
const DEFAULT_IMAGE = "news/celebrating-the-launch-of-the-polish-chamber-of-commerce-in-the-philippines-pccp/03";
/** eyebrow is accepted for call-site compatibility and intentionally not rendered. image: undefined = default photo, null = none. */
type Props = { eyebrow?: string; title: string; lede?: string; crumbs?: Crumb[]; children?: ReactNode; image?: string | null };

/** Inner-page title band: navy with a real photograph on the right at large sizes, a light film grain, one H1 per page. */
export function PageHero({ title, lede, crumbs = [], children, image }: Props) {
  const { t } = useTranslation("common");
  const photo = image === undefined ? DEFAULT_IMAGE : image;
  return (
    <section className="dark-surface relative isolate overflow-hidden bg-navy text-white">
      {photo && (
        <div aria-hidden className="absolute inset-y-0 right-0 hidden w-[44%] overflow-hidden lg:block">
          <Img k={photo} alt="" sizes="45vw" eager className="hero-zoom h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-navy via-navy/40 to-navy/10" />
        </div>
      )}
      <div aria-hidden className="grain grain-static" />
      <div className="container-x relative py-16 md:py-24 lg:py-32">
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
        <div className="hero-in max-w-3xl lg:max-w-[52%]">
          <h1 className="display text-white" style={{ fontSize: "clamp(2.4rem, 5vw, 4.4rem)" }}><RiseWords text={title} step={55} /></h1>
          {lede && <p className="lede mt-6">{lede}</p>}
          {children && <div className="cta-row mt-8 flex flex-wrap gap-3 sm:gap-4">{children}</div>}
        </div>
        {photo && <Img k={photo} alt="" sizes="100vw" className="mt-10 aspect-[16/8] w-full rounded-xl object-cover lg:hidden" />}
      </div>
    </section>
  );
}
