import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { intlLocale } from "../../lib/locale";
import { useLocale } from "../../lib/locale-context";

const offsetHours = (tz: string, at: Date) => {
  const part = new Intl.DateTimeFormat("en", { timeZone: tz, timeZoneName: "longOffset" }).formatToParts(at).find((p) => p.type === "timeZoneName")?.value ?? "GMT";
  const m = part.match(/GMT([+-])(\d{2}):(\d{2})/);
  return m ? (m[1] === "-" ? -1 : 1) * (Number(m[2]) + Number(m[3]) / 60) : 0;
};

/** Live local times in Warsaw and Manila. Rendered after hydration only, so the prerendered HTML never shows a stale time. */
export function Clocks() {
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
  return (
    <div className="mt-10 flex flex-wrap items-end gap-x-10 gap-y-4 border-t border-white/15 pt-6" aria-label={t("time.local")} role="group">
      <div className={cell}>
        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-gold">{t("time.warsaw")}</span>
        <span className="font-display text-3xl font-extrabold tabular-nums text-white md:text-4xl">{fmt("Europe/Warsaw")}</span>
      </div>
      <div className={cell}>
        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-gold">{t("time.manila")}</span>
        <span className="font-display text-3xl font-extrabold tabular-nums text-white md:text-4xl">{fmt("Asia/Manila")}</span>
      </div>
      <p className="basis-full text-sm text-white/60 sm:basis-auto">{t("time.ahead", { count: diff })}</p>
    </div>
  );
}
