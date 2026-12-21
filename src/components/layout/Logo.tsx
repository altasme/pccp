import { ORG } from "../../content/site";

/** The official logo as supplied (resized only). `plate` puts it on white for dark backgrounds, since only the one variant exists. */
export function Logo({ height = 44, plate = false }: { height?: number; plate?: boolean }) {
  const width = Math.round((height * ORG.logo.w) / ORG.logo.h);
  const img = (
    <img
      src="/brand/pccp-logo-320.webp"
      srcSet="/brand/pccp-logo-320.webp 320w, /brand/pccp-logo-640.webp 640w"
      sizes={`${width}px`}
      width={width}
      height={height}
      alt={ORG.shortName}
      decoding="async"
      style={{ height, width: "auto" }}
    />
  );
  if (!plate) return img;
  return <span className="inline-flex rounded-lg bg-white px-4 py-3">{img}</span>;
}
