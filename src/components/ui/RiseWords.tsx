import type { CSSProperties } from "react";

/** Headline text whose words rise out of a mask one after another. The text stays one readable string for assistive tech and search. */
export function RiseWords({ text, step = 70 }: { text: string; step?: number }) {
  const words = text.split(" ");
  return (
    <>
      {words.map((w, i) => (
        <span key={`${w}-${i}`}>
          <span className="rise-mask"><span className="rise-word" style={{ "--d": `${i * step}ms` } as CSSProperties}>{w}</span></span>
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </>
  );
}
