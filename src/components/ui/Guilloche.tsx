import { useId } from "react";

/**
 * Engraved guilloche line work, the security pattern of credentials and banknotes, drawn as pure line (no fills).
 * Geometry is deterministic so server and client render identical markup.
 */
const TAU = Math.PI * 2;
const r2 = (n: number) => Math.round(n * 100) / 100;

function roseLayer(cx: number, cy: number, R: number, lobes: number, phase: number, depth: number, steps = 360) {
  let d = "";
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * TAU;
    const rho = R * (1 - depth + depth * Math.cos(lobes * a + phase));
    d += `${i ? "L" : "M"}${r2(cx + rho * Math.cos(a))} ${r2(cy + rho * Math.sin(a))}`;
  }
  return d + "Z";
}

type RosetteProps = { size?: number; lobes?: number; layers?: number; className?: string; stroke?: string; strokeWidth?: number };

/** A rosette: layered rose curves whose phases drift, producing the classic moire mesh. Decorative. */
export function Rosette({ size = 240, lobes = 12, layers = 48, className = "", stroke = "currentColor", strokeWidth = 0.6 }: RosetteProps) {
  const c = 100;
  const paths = Array.from({ length: layers }, (_, i) => roseLayer(c, c, 92, lobes, (i / layers) * TAU, 0.17));
  const inner = Array.from({ length: Math.round(layers / 2) }, (_, i) => roseLayer(c, c, 52, lobes * 2, (i / layers) * TAU * 2, 0.26, 240));
  const mid = Array.from({ length: Math.round(layers / 2) }, (_, i) => roseLayer(c, c, 74, Math.round(lobes * 1.5), -(i / layers) * TAU * 2, 0.2, 300));
  return (
    <svg aria-hidden focusable="false" viewBox="0 0 200 200" width={size} height={size} className={className} fill="none" stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round">
      {paths.map((d, i) => <path key={i} d={d} />)}
      {mid.map((d, i) => <path key={`m${i}`} d={d} />)}
      {inner.map((d, i) => <path key={`i${i}`} d={d} />)}
      <circle cx={c} cy={c} r={97} />
      <circle cx={c} cy={c} r={99.2} strokeWidth={strokeWidth * 1.6} />
    </svg>
  );
}

type BandProps = { className?: string; height?: number; strokeWidth?: number };

/** A horizontal engraved band: interlaced waves that tile edge to edge. Stretches to its container. Decorative. */
export function GuillocheBand({ className = "", height = 28, strokeWidth = 0.7 }: BandProps) {
  const id = useId();
  const W = 240, A = height * 0.36;
  const waves = Array.from({ length: 9 }, (_, i) => {
    const phase = (i / 9) * TAU, k = i % 2 ? 2 : 3;
    let d = "";
    for (let x = 0; x <= W; x += 3) {
      const y = height / 2 + A * Math.sin((x / W) * TAU * k + phase) * (0.55 + 0.45 * Math.cos((x / W) * TAU * 1 + phase / 2));
      d += `${x ? "L" : "M"}${x} ${r2(y)}`;
    }
    return d;
  });
  return (
    <svg aria-hidden focusable="false" width="100%" height={height} className={className} fill="none" stroke="currentColor" strokeWidth={strokeWidth}>
      <defs>
        <pattern id={id} width={W} height={height} patternUnits="userSpaceOnUse">
          {waves.map((d, i) => <path key={i} d={d} />)}
        </pattern>
      </defs>
      <rect width="100%" height={height} fill={`url(#${id})`} stroke="none" />
      <line x1="0" y1="0.5" x2="100%" y2="0.5" />
      <line x1="0" y1={height - 0.5} x2="100%" y2={height - 0.5} />
    </svg>
  );
}

type SealProps = { text: string; size?: number; className?: string; tone?: "gold" | "navy" };

/** The chamber seal: guilloche rosette ringed by the institution's name, set on a circle. Decorative (aria-hidden). */
export function Seal({ text, size = 200, className = "", tone = "gold" }: SealProps) {
  const id = useId();
  const color = tone === "gold" ? "#B99A62" : "#142B45";
  const label = `${text.toUpperCase()}  \u00B7`;
  return (
    <svg aria-hidden focusable="false" viewBox="0 0 240 240" width={size} height={size} className={className} style={{ color }}>
      <defs><path id={id} d="M120 26 a94 94 0 1 1 0 188 a94 94 0 1 1 0 -188" /></defs>
      <circle cx="120" cy="120" r="117" fill="#0B1D30" fillOpacity="0.9" />
      <g fill="none" stroke="currentColor">
        <circle cx="120" cy="120" r="116" strokeWidth="1.2" />
        <circle cx="120" cy="120" r="112" strokeWidth="0.5" />
        <circle cx="120" cy="120" r="76" strokeWidth="0.5" />
        <circle cx="120" cy="120" r="72" strokeWidth="1" />
      </g>
      <text fill="currentColor" fontFamily="Inter Variable, Inter, sans-serif" fontSize="9.6" fontWeight="600">
        <textPath href={`#${id}`} startOffset="0" textLength="578" lengthAdjust="spacing">{label}</textPath>
      </text>
      <g transform="translate(50 50) scale(0.7)"><Rosette size={200} lobes={10} layers={40} stroke="currentColor" strokeWidth={0.4} className="" /></g>
      <circle cx="120" cy="120" r="33" fill="#0B1D30" stroke="currentColor" strokeWidth="1" />
      <circle cx="120" cy="120" r="29.5" fill="none" stroke="currentColor" strokeWidth="0.4" />
      <text x="120" y="125.5" textAnchor="middle" fill="currentColor" fontFamily="'Libre Caslon Display', serif" fontSize="15.5" letterSpacing="0.6">PCCP</text>
    </svg>
  );
}
