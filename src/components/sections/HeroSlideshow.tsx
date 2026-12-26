import { useEffect, useState } from "react";
import { heroMobileSources, heroSources } from "../../lib/image";

/** `mobileKey` is an optional portrait (9:16) photo shown instead on phones, so the slide is not cropped to a sliver. */
export type HeroSlide = { key: string; position?: string; mobileKey?: string | null };
type Props = { slides: HeroSlide[]; interval?: number };


/**
 * Full-bleed photographic slideshow. Each slide crossfades in and drifts slowly (zoom and pan) while it is shown; a row of thin
 * bars tracks the sequence. The first slide is a real image in the HTML (the LCP element). Later slides mount one step ahead
 * of the one showing, so a visitor downloads only the photos they are about to see.
 * By client decision there is no pause control. Motion stops under prefers-reduced-motion and while the tab is hidden.
 */
export function HeroSlideshow({ slides, interval = 4000 }: Props) {
  const [index, setIndex] = useState(0);
  const [mounted, setMounted] = useState(false);
  const [moving, setMoving] = useState(false);
  // Highest slide index allowed in the page so far: the next slide preloads while the current one shows.
  const [reach, setReach] = useState(0);

  useEffect(() => {
    setMounted(true);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setMoving(!reduce.matches && document.visibilityState === "visible");
    update();
    reduce.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    return () => { reduce.removeEventListener("change", update); document.removeEventListener("visibilitychange", update); };
  }, []);

  useEffect(() => {
    if (!moving) return;
    setReach((r) => Math.max(r, Math.min(index + 1, slides.length - 1)));
  }, [moving, index, slides.length]);

  useEffect(() => {
    if (!moving || slides.length < 2) return;
    const id = window.setTimeout(() => setIndex((i) => (i + 1) % slides.length), interval);
    return () => window.clearTimeout(id);
  }, [moving, index, interval, slides.length]);

  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden" style={{ ["--slide-ms" as string]: `${interval}ms` }}>
      {slides.map((s, i) => {
        if (i > 0 && (!mounted || i > reach)) return null;
        const active = i === index;
        return (
          <picture key={`${s.key}-${i}`}>
            {s.mobileKey && <source media="(max-width: 767px)" sizes="100vw" {...heroMobileSources(s.mobileKey)} />}
          <img
            {...heroSources(s.key)}
            sizes="100vw"
            alt=""
            width={1672}
            height={941}
            decoding="async"
            loading="eager"
            {...(i === 0 ? { fetchpriority: "high" } : {})}
            data-dir={i % 4}
            className={`slide absolute inset-0 h-full w-full object-cover ${active ? "is-active" : ""} ${active && moving ? "is-moving" : ""}`}
            style={{ objectPosition: s.position ?? "50% 50%" }}
          />
          </picture>
        );
      })}
      {slides.length > 1 && (
        <div className="absolute right-5 top-6 z-20 flex gap-1.5 sm:right-8 sm:top-8">
          {slides.map((s, i) => (
            <span key={`${s.key}-${i}`} className="relative h-[3px] w-6 overflow-hidden rounded-full bg-white/30 sm:w-8">
              <span className={`slide-bar absolute inset-0 origin-left bg-white ${i < index ? "is-done" : ""} ${i === index && moving ? "is-running" : ""} ${i === index && !moving ? "is-done" : ""}`} />
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
