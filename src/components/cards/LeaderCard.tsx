import type { Leader } from "../../content/types";
import { pickText, useLocale } from "../../lib/locale-context";
import { Img } from "../ui/Img";

/** Portrait as supplied by PCCP. Without a photo (PH-06) a neutral initials avatar is shown, never a stock face. */
export function LeaderCard({ leader, size = "lg" }: { leader: Leader; size?: "lg" | "sm" }) {
  const locale = useLocale();
  const initials = leader.name.split(" ").map((p) => p[0]).join("").slice(0, 2);
  const dim = size === "lg" ? "h-56 w-56 md:h-64 md:w-64" : "h-40 w-40 md:h-44 md:w-44";
  return (
    <figure className="text-center">
      <div className={`relative mx-auto ${dim}`}>
        <span aria-hidden className="absolute -inset-2 rounded-full border-2 border-red/0 transition-all duration-500 group-hover:border-red/100" />
        {leader.photo ? (
          <Img k={leader.photo} alt={leader.name} sizes="256px" className="h-full w-full rounded-full object-cover shadow-[0_20px_50px_-20px_rgba(11,29,48,0.5)] ring-4 ring-white" />
        ) : (
          <div aria-hidden data-ph="PH-06" className="flex h-full w-full items-center justify-center rounded-full bg-navy font-display text-4xl font-bold text-white">{initials}</div>
        )}
      </div>
      <figcaption className="mt-6">
        <p className="font-display text-xl font-bold text-navy">{leader.name}</p>
        <p className="mt-1 text-sm font-semibold uppercase tracking-[0.12em] text-gold-ink">{pickText(leader.position, locale)}</p>
        {leader.organization && <p className="mt-1 text-sm text-slate">{pickText(leader.organization, locale)}</p>}
      </figcaption>
    </figure>
  );
}
