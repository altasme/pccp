import type { CSSProperties } from "react";
import { imageEntry, imageSrc, imageSrcSet } from "../../lib/image";

type Props = { k: string; alt: string; sizes?: string; eager?: boolean; className?: string; style?: CSSProperties; prefer?: number };

/** Responsive WebP with explicit dimensions (no layout shift). Lazy by default. */
export function Img({ k, alt, sizes = "(min-width: 1024px) 40vw, 100vw", eager, className, style, prefer }: Props) {
  const e = imageEntry(k);
  return (
    <img
      src={imageSrc(k, prefer)}
      srcSet={imageSrcSet(k)}
      sizes={sizes}
      width={e.w}
      height={e.h}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      {...(eager ? { fetchpriority: "high" } : {})}
      className={className}
      style={style}
    />
  );
}
