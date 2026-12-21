import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

type Props = { src: string; srcSmall?: string; type: string; poster: string; width: number; height: number };

/**
 * Full-bleed muted looping video. The poster is a real image in the HTML (it is the LCP element and the fallback), and the video
 * mounts after hydration only when it is welcome: not under reduced motion, not with data-saver, not on a 2g or slow-2g link.
 * A pause control is always present once the video plays (WCAG 2.2.2).
 */
export function HeroVideo({ src, srcSmall, type, poster, width, height }: Props) {
  const { t } = useTranslation("common");
  const ref = useRef<HTMLVideoElement | null>(null);
  const [allowed, setAllowed] = useState(false);
  const [small, setSmall] = useState(false);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    const slow = !!conn && (conn.saveData === true || conn.effectiveType === "2g" || conn.effectiveType === "slow-2g");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setSmall(window.matchMedia("(max-width: 900px)").matches);
    setAllowed(!slow && !reduce);
  }, []);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) { void v.play(); setPlaying(true); } else { v.pause(); setPlaying(false); }
  };

  return (
    <>
      <img src={poster} alt="" width={width} height={height} decoding="async" {...{ fetchpriority: "high" }} className="hero-zoom absolute inset-0 h-full w-full object-cover" />
      {allowed && (
        <video key={small ? "s" : "l"} ref={ref} className="hero-zoom absolute inset-0 h-full w-full object-cover" autoPlay muted loop playsInline preload="metadata" poster={poster} aria-hidden tabIndex={-1} disablePictureInPicture>
          <source src={small && srcSmall ? srcSmall : src} type={type} />
        </video>
      )}
      {allowed && (
        <button type="button" onClick={toggle} aria-label={playing ? t("video.pause") : t("video.play")} className="absolute right-5 top-5 z-20 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/60 bg-navy-deep/60 text-white transition-colors hover:bg-white hover:text-navy-deep sm:right-8 sm:top-8">
          {playing ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}
        </button>
      )}
    </>
  );
}
