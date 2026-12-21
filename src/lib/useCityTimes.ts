import { useEffect, useState } from "react";
import { intlLocale } from "./locale";
import { useLocale } from "./locale-context";

const offsetHours = (tz: string, at: Date) => {
  const part = new Intl.DateTimeFormat("en", { timeZone: tz, timeZoneName: "longOffset" }).formatToParts(at).find((p) => p.type === "timeZoneName")?.value ?? "GMT";
  const m = part.match(/GMT([+-])(\d{2}):(\d{2})/);
  return m ? (m[1] === "-" ? -1 : 1) * (Number(m[2]) + Number(m[3]) / 60) : 0;
};

/** Live local times in Warsaw and Manila. Empty ("--:--") until after hydration, so prerendered HTML never shows a stale time. */
export function useCityTimes() {
  const locale = useLocale();
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(id);
  }, []);
  const fmt = (tz: string) => (now ? new Intl.DateTimeFormat(intlLocale(locale), { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: tz }).format(now) : "--:--");
  const diff = now ? Math.round(offsetHours("Asia/Manila", now) - offsetHours("Europe/Warsaw", now)) : 7;
  return { warsaw: fmt("Europe/Warsaw"), manila: fmt("Asia/Manila"), diff };
}
