import { ArrowRight, ExternalLink } from "lucide-react";
import type { ReactNode } from "react";
import { LLink } from "../../lib/locale-context";

type Variant = "primary" | "red" | "outline" | "light" | "ghost-light";
const cls = (v: Variant, extra = "") => `btn btn-${v} ${extra}`;

type CommonProps = { variant?: Variant; className?: string; children: ReactNode; arrow?: boolean; onClick?: () => void };

/** Internal link, locale-aware. */
export function ButtonLink({ to, variant = "primary", className, children, arrow = true, onClick }: CommonProps & { to: string }) {
  return (
    <LLink to={to} className={cls(variant, className)} onClick={onClick}>
      {children}
      {arrow && <ArrowRight size={18} aria-hidden className="arrow" />}
    </LLink>
  );
}

/** External or mailto link. External http(s) links open in a new tab with rel="noopener noreferrer". */
export function ButtonExternal({ href, variant = "primary", className, children, newTabLabel, onClick, icon }: CommonProps & { href: string; newTabLabel?: string; icon?: ReactNode }) {
  const external = /^https?:/.test(href);
  return (
    <a href={href} className={cls(variant, className)} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})} onClick={onClick}>
      {icon}
      {children}
      {external ? <ExternalLink size={16} aria-hidden /> : null}
      {external && newTabLabel ? <span className="sr-only">({newTabLabel})</span> : null}
    </a>
  );
}
