import { describe, expect, it } from "vitest";
import { withHeroPreload } from "../shared/hero-preload.mjs";

const page = (hero: string) => `<html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>x</title></head><body>${hero}</body></html>`;
const PICTURE = '<picture><source media="(max-width: 767px)" sizes="100vw" srcset="/m-540.webp 540w, /m-941.webp 941w"><img src="/w-1672.webp" srcset="/w-900.webp 900w, /w-1672.webp 1672w" sizes="100vw" alt="" class="slide absolute"></picture>';

describe("hero preload", () => {
  it("preloads the phone and desktop photos under exclusive media queries", () => {
    const out = withHeroPreload(page(PICTURE));
    expect(out).toContain('media="(max-width: 767px)" imagesrcset="/m-540.webp 540w, /m-941.webp 941w"');
    expect(out).toContain('media="(min-width: 768px)" imagesrcset="/w-900.webp 900w, /w-1672.webp 1672w"');
    expect(out.indexOf("data-hero-preload")).toBeGreaterThan(out.indexOf('name="viewport"'));
    expect(out.indexOf("data-hero-preload")).toBeLessThan(out.indexOf("<title>"));
  });
  it("replaces earlier hints instead of adding more", () => {
    const once = withHeroPreload(page(PICTURE));
    expect(withHeroPreload(once).match(/data-hero-preload/g)).toHaveLength(2);
  });
  it("uses one unconditional hint without a phone photo, and none without a hero", () => {
    const img = '<img src="/w.webp" srcset="/w-900.webp 900w" sizes="100vw" alt="" class="slide absolute">';
    expect(withHeroPreload(page(img)).match(/data-hero-preload/g)).toHaveLength(1);
    expect(withHeroPreload(page("<p>no hero</p>"))).not.toContain("data-hero-preload");
  });
});
