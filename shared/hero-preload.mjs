// Preload hints for the first hero photo (the Home page's largest paint), derived from the page's own rendered hero
// markup so they always name the photo actually shown. They are written as plain tags, outside the head manager:
// it rebuilds its tags after load and would set `media` last, which makes phones fetch the desktop photo too.
// They go straight after the viewport tag: before it, a phone still lays out at 980 px and would match the desktop rule.
// Used by scripts/postbuild.mjs (prerendered pages) and worker/site.ts (pages rendered after an admin publish).

const PICTURE = /<picture><source media="([^"]+)" sizes="100vw" srcset="([^"]+)"><img src="[^"]*" srcset="([^"]+)"/;
const IMG = /<img src="[^"]*" srcset="([^"]+)" sizes="100vw"[^>]*class="slide /;
const TAG = /<link data-hero-preload="1"[^>]*>/g;
const VIEWPORT = /<meta name="viewport"[^>]*>/;

const insert = (html, tags) => (VIEWPORT.test(html) ? html.replace(VIEWPORT, (m) => m + tags) : html.replace("<head>", `<head>${tags}`));

/** @param {string} html a full page; returns it with hero preload hints in the head (none if the page has no hero). */
export function withHeroPreload(html) {
  const out = html.replace(TAG, "");
  const link = (srcset, media) =>
    `<link data-hero-preload="1" rel="preload" as="image" type="image/webp"${media ? ` media="${media}"` : ""} imagesrcset="${srcset}" imagesizes="100vw" fetchpriority="high">`;
  const p = out.match(PICTURE);
  if (p) {
    const wideMedia = p[1] === "(max-width: 767px)" ? "(min-width: 768px)" : `not all and ${p[1]}`;
    return insert(out, link(p[2], p[1]) + link(p[3], wideMedia));
  }
  const i = out.match(IMG);
  return i ? insert(out, link(i[1])) : out;
}
