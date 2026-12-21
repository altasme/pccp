import manifest from "../content/image-manifest.json";

type Entry = { widths: number[]; ratio: number; w: number; h: number };
const MANIFEST = manifest as Record<string, Entry>;

export const imageBase = "/assets/img";

export function imageEntry(key: string): Entry {
  const e = MANIFEST[key];
  if (!e) throw new Error(`Unknown image key: ${key}`);
  return e;
}

export function imageSrcSet(key: string): string {
  return imageEntry(key).widths.map((w) => `${imageBase}/${key}-${w}.webp ${w}w`).join(", ");
}

export function imageSrc(key: string, prefer = 960): string {
  const e = imageEntry(key);
  const w = e.widths.find((x) => x >= prefer) ?? e.widths[e.widths.length - 1];
  return `${imageBase}/${key}-${w}.webp`;
}

export function logoSrc(width: 320 | 640 = 320) {
  return `/brand/pccp-logo-${width}.webp`;
}
