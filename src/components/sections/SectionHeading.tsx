import type { ReactNode } from "react";

type Props = { eyebrow?: string; title: string; children?: ReactNode; align?: "left" | "center"; as?: "h2" | "h3"; className?: string };

export function SectionHeading({ eyebrow, title, children, align = "left", as: Tag = "h2", className = "" }: Props) {
  return (
    <div className={`${align === "center" ? "mx-auto text-center" : ""} max-w-3xl ${className}`}>
      {eyebrow && <p className={`eyebrow ${align === "center" ? "justify-center" : ""}`}>{eyebrow}</p>}
      <Tag className="h2 mt-4">{title}</Tag>
      {children && <div className="lede mt-5">{children}</div>}
    </div>
  );
}
