import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { intlLocale } from "../../lib/locale";
import { useLocale } from "../../lib/locale-context";

const offsetHours = (tz: string, at: Date) => {
  const part = new Intl.DateTimeFormat("en", { timeZone: tz, timeZoneName: "longOffset" }).formatToParts(at).find((p) => p.type === "timeZoneName")?.value ?? "GMT";
  const m = part.match(/GMT([+-])(\d{2}):(\d{2})/);
  return m ? (m[1] === "-" ? -1 : 1) * (Number(m[2]) + Number(m[3]) / 60) : 0;
};

/** Live local times in Warsaw and Manila, set like a document's dateline. Rendered after hydration only, so prerendered HTML never shows a stale time. */
export function Clocks({ className = "" }: { className?: string }) {
  const { t } = useTranslation("common");
  const locale = useLocale();
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(id);
  }, []);
  const fmt = (tz: string) => (now ? new Intl.DateTimeFormat(intlLocale(locale), { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: tz }).format(now) : "--:--");
  const diff = now ? Math.round(offsetHours("Asia/Manila", now) - offsetHours("Europe/Warsaw", now)) : 7;
  const cell = "flex items-baseline gap-3";
  const time = "font-sans text-xl font-medium tabular-nums tracking-wide text-white md:text-2xl";
  return (
    <div className={`flex flex-wrap items-baseline gap-x-8 gap-y-2 ${className}`} aria-label={t("time.local")} role="group">
      <div className={cell}><span className="label">{t("time.warsaw")}</span><span className={time}>{fmt("Europe/Warsaw")}</span></div>
      <div className={cell}><span className="label">{t("time.manila")}</span><span className={time}>{fmt("Asia/Manila")}</span></div>
      <p className="text-sm text-white/70">{t("time.ahead", { count: diff })}</p>
    </div>
  );
}
