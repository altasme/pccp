import type { Leader } from "../../content/types";
import { pickText, useLocale } from "../../lib/locale-context";
import { Img } from "../ui/Img";

/** Portrait as supplied by PCCP, set as a framed print. Without a photo (PH-06) a neutral initials plate is shown, never a stock face. */
export function LeaderCard({ leader, size = "lg" }: { leader: Leader; size?: "lg" | "sm" }) {
  const locale = useLocale();
  const initials = leader.name.split(" ").map((p) => p[0]).join("").slice(0, 2);
  return (
    <figure className="h-full">
      <div className="plate-mat">
        {leader.photo ? (
          <Img k={leader.photo} alt={leader.name} sizes={size === "lg" ? "(min-width: 768px) 24rem, 90vw" : "(min-width: 1024px) 14rem, 45vw"} className="aspect-[4/5] w-full object-cover" />
        ) : (
          <div aria-hidden data-ph="PH-06" className="flex aspect-[4/5] w-full items-center justify-center bg-navy font-display text-5xl text-white">{initials}</div>
        )}
      </div>
      <figcaption className="mt-5 border-t border-navy pt-4">
        <p className={`font-display text-navy ${size === "lg" ? "text-2xl" : "text-xl"}`}>{leader.name}</p>
        <p className="label mt-2">{pickText(leader.position, locale)}</p>
        {leader.organization && <p className="mt-1 text-sm text-slate">{pickText(leader.organization, locale)}</p>}
      </figcaption>
    </figure>
  );
}
