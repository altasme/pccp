import type { ReactNode } from "react";

/** eyebrow is accepted for call-site compatibility and intentionally not rendered: labels above headings are not part of this system. */
type Props = { eyebrow?: string; title: string; children?: ReactNode; align?: "left" | "center"; as?: "h2" | "h3"; className?: string };

export function SectionHeading({ title, children, align = "left", as: Tag = "h2", className = "" }: Props) {
  return (
    <div className={`${align === "center" ? "mx-auto text-center" : ""} max-w-3xl ${className}`}>
      <Tag className="h2">{title}</Tag>
      {children && <div className="lede mt-5">{children}</div>}
    </div>
  );
}
