import { useEffect, useState } from "react";
import { MAP } from "../../content/map-data";

const [wx, wy] = MAP.warsaw;
const [mx, my] = MAP.manila;
const cx = (wx + mx) / 2;
const cy = -40;
const ARC = `M${wx} ${wy} Q${cx} ${cy} ${mx} ${my}`;

/** Dotted map of Europe and Southeast Asia with an arc linking Warsaw and Manila. Pure SVG, generated at build time. */
export function HeroMap({ label, warsaw, manila }: { label: string; warsaw: string; manila: string }) {
  const [calm, setCalm] = useState(false);
  useEffect(() => { setCalm(window.matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);
  const pin = (x: number, y: number) => ({ left: `${(x / MAP.w) * 100}%`, top: `${(y / MAP.h) * 100}%` });
  return (
    <div className="relative w-full" style={{ aspectRatio: `${MAP.w} / ${MAP.h}`, maskImage: "linear-gradient(to right, transparent 0, #000 14%, #000 92%, transparent 100%)", WebkitMaskImage: "linear-gradient(to right, transparent 0, #000 14%, #000 92%, transparent 100%)" }}>
      <img aria-hidden alt="" src="/assets/map-dots.svg" width={MAP.w} height={MAP.h} className="map-dots absolute inset-0 h-full w-full opacity-50" {...{ fetchpriority: "high" }} />
      <svg viewBox={`0 0 ${MAP.w} ${MAP.h}`} role="img" aria-label={label} className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id="arcGrad" gradientUnits="userSpaceOnUse" x1={wx} y1={wy} x2={mx} y2={my}>
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="1" stopColor="#ff3b5c" />
          </linearGradient>
          <filter id="glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="4" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        </defs>
        <path className="map-arc" d={ARC} pathLength={1} fill="none" stroke="url(#arcGrad)" strokeWidth="3" strokeLinecap="round" filter="url(#glow)" />
        {!calm && (
          <circle r="5" fill="#fff" filter="url(#glow)">
            <animateMotion dur="6s" begin="3s" repeatCount="indefinite" path={ARC} keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines="0.45 0 0.2 1" />
          </circle>
        )}
        {[[wx, wy], [mx, my]].map(([x, y], i) => (
          <g key={i}>
            <circle className="map-pulse" cx={x} cy={y} r="9" fill="none" stroke="#ff3b5c" strokeWidth="2" style={{ animationDelay: `${i * 0.9}s` }} />
            <circle cx={x} cy={y} r="7" fill="#fff" />
            <circle cx={x} cy={y} r="3.2" fill="#d61b39" />
          </g>
        ))}
      </svg>
      <span className="pointer-events-none absolute -translate-x-1/2 -translate-y-[170%] whitespace-nowrap rounded-md bg-white px-2.5 py-1 text-[0.7rem] font-bold uppercase tracking-[0.14em] text-navy sm:text-xs" style={pin(wx, wy)}>{warsaw}</span>
      <span className="pointer-events-none absolute -translate-x-1/2 translate-y-[90%] whitespace-nowrap rounded-md bg-white px-2.5 py-1 text-[0.7rem] font-bold uppercase tracking-[0.14em] text-navy sm:text-xs" style={pin(mx, my)}>{manila}</span>
    </div>
  );
}
