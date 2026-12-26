import manifest from "../content/image-manifest.json";
import { imageOverride, mediaEntry, type MediaEntry } from "../content/runtime";
import { IMAGE_SLOTS, type ImageSlot } from "../content/images";

type Entry = MediaEntry;
const MANIFEST = manifest as Record<string, Entry>;

export const imageBase = "/assets/img";

/** Built-in images live under /assets/img; images uploaded in the admin ("media/<id>") are served from R2 at /media/. */
const fileBase = (key: string) => (key.startsWith("media/") ? `/${key}` : `${imageBase}/${key}`);

export function hasImage(key: string): boolean { return Boolean(MANIFEST[key] ?? mediaEntry(key)); }

export function imageEntry(key: string): Entry {
  const e = MANIFEST[key] ?? mediaEntry(key);
  if (!e) throw new Error(`Unknown image key: ${key}`);
  return e;
}

export function imageSrcSet(key: string): string {
  return imageEntry(key).widths.map((w) => `${fileBase(key)}-${w}.webp ${w}w`).join(", ");
}

export function imageSrc(key: string, prefer = 960): string {
  const e = imageEntry(key);
  const w = e.widths.find((x) => x >= prefer) ?? e.widths[e.widths.length - 1];
  return `${fileBase(key)}-${w}.webp`;
}

/** The image shown in a page slot: the admin's choice when it still exists, else the built-in default. */
export function slotImage(slot: ImageSlot): string {
  const o = imageOverride(slot);
  return o && hasImage(o) ? o : IMAGE_SLOTS[slot].default;
}

/** The logo: an uploaded replacement when PCCP sets one in the admin, else the official file. */
export function logoSources(): { src: string; srcSet: string; w: number; h: number } | null {
  const o = imageOverride("global.logo");
  if (!o || !hasImage(o)) return null;
  const e = imageEntry(o);
  return { src: imageSrc(o, 640), srcSet: imageSrcSet(o), w: e.w, h: e.h };
}

/** Hero slides: built-in "hero/slide-N" files, or uploaded images. */
export function heroSources(key: string): { src: string; srcSet: string } {
  if (key.startsWith("hero/")) {
    const b = `/assets/${key}`;
    return { src: `${b}-1672.webp`, srcSet: `${b}-900.webp 900w, ${b}-1672.webp 1672w` };
  }
  return { src: imageSrc(key, 1600), srcSet: imageSrcSet(key) };
}

/** Portrait (9:16) version of a hero slide for phones: built-in "hero/slide-N" uses slide-N-m-{540,720,941}.webp. */
export function heroMobileSources(key: string): { srcSet: string } {
  if (key.startsWith("hero/")) { const b = `/assets/${key}-m`; return { srcSet: `${b}-540.webp 540w, ${b}-720.webp 720w, ${b}-941.webp 941w` }; }
  return { srcSet: imageSrcSet(key) };
}

export function logoSrc(width: 320 | 640 = 320) {
  return `/brand/pccp-logo-${width}.webp`;
}
