import { useTranslation } from "react-i18next";
import { useCityTimes } from "../../lib/useCityTimes";

const PATH = "M6 78 C 380 -26, 820 -26, 1194 78";

/** A line drawn from Warsaw to Manila across the foot of the hero, with a live local time at each end. */
export function HeroRoute() {
  const { t } = useTranslation("common");
  const { warsaw, manila, diff } = useCityTimes();
  const city = "flex items-baseline gap-3";
  const time = "font-display text-2xl font-bold tabular-nums tracking-tight text-white sm:text-3xl";
  return (
    <div className="container-x relative pb-5 sm:pb-7" role="group" aria-label={t("time.local")}>
      <svg viewBox="0 0 1200 90" className="route hidden h-auto w-full overflow-visible sm:block" aria-hidden focusable="false">
        <path d={PATH} fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="1.25" pathLength={1} className="route-path" />
        <circle cx="6" cy="78" r="5" fill="#fff" className="route-end" />
        <circle cx="1194" cy="78" r="5" fill="#fff" className="route-end" />
        <circle r="4.5" fill="#d61b39" stroke="#fff" strokeWidth="1.5" className="route-dot">
          <animateMotion dur="9s" begin="3.2s" repeatCount="indefinite" path={PATH} />
        </circle>
      </svg>
      <div className="flex items-end justify-between gap-6 sm:-mt-1">
        <div className={city}><span className="label !text-white/90">{t("time.warsaw")}</span><span className={time}>{warsaw}</span></div>
        <p className="hidden pb-1 text-sm text-white/90 md:block">{t("time.ahead", { count: diff })}</p>
        <div className={city}><span className="label !text-white/90">{t("time.manila")}</span><span className={time}>{manila}</span></div>
      </div>
    </div>
  );
}
