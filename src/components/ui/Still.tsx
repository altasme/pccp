/** Frames taken from the footage PCCP supplied (public/assets/stills). Captions never name a place; the licence is to be confirmed by PCCP. */
export function Still({ name, alt = "", className = "", sizes = "100vw", eager }: { name: string; alt?: string; className?: string; sizes?: string; eager?: boolean }) {
  return (
    <img
      src={`/assets/stills/${name}-1600.webp`}
      srcSet={`/assets/stills/${name}-800.webp 800w, /assets/stills/${name}-1600.webp 1600w`}
      sizes={sizes}
      width={1600}
      height={900}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className={className}
    />
  );
}
