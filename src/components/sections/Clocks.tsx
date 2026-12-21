import { useTranslation } from "react-i18next";
import { useCityTimes } from "../../lib/useCityTimes";

/** Compact Warsaw and Manila clocks, used in the footer. */
export function Clocks({ className = "" }: { className?: string }) {
  const { t } = useTranslation("common");
  const { warsaw, manila, diff } = useCityTimes();
  const cell = "flex items-baseline gap-3";
  const time = "font-sans text-lg font-semibold tabular-nums text-white";
  return (
    <div className={`flex flex-col gap-1.5 ${className}`} aria-label={t("time.local")} role="group">
      <div className={cell}><span className="label">{t("time.warsaw")}</span><span className={`${time} tnum`}>{warsaw}</span></div>
      <div className={cell}><span className="label">{t("time.manila")}</span><span className={`${time} tnum`}>{manila}</span></div>
      <p className="text-sm text-white/70">{t("time.ahead", { count: diff })}</p>
    </div>
  );
}
