# DESIGN: PCCP (credential letterhead)

**Thesis:** the site is a credential. Engraved line work, ruled columns, one seal. It refuses cards with icon tiles, eyebrow labels, startup glow and rounded everything.

## Color
- Navy ink `#0B1D30` (deep fields), navy for headings and rules, cool document white `#FBFCFD` and `#F3F5F8` grounds, hairline `#D5DCE5`, slate text `#4D5D6E`.
- Gold foil hairline and gold labels on navy only; gold-ink `#7F6128` on light grounds.
- Red `#D61B39` is the action color (buttons, seal accents). White on red measures 5.15:1.

## Type
- Display: Libre Caslon Display 400, no synthesis. Text and labels: Inter. Labels are small caps, 0.75rem, tracking 0.14em.

## Shape and depth
- Square corners (2px on controls). `.plate` is a 1px navy border with an inset second rule. Only soft paper shadows. No glow, glass or gradient text.

## Signature elements
- Guilloche rosette and band (`src/components/ui/Guilloche.tsx`), PCCP seal with the full name around the ring, double-rule gold frame on the hero.

## Hero
- Muted looping video under a flat navy tint, Warsaw and Manila clocks, pause control, poster fallback for reduced motion and slow connections.

## Motion
- One authored moment (hero entrance), gentle reveals, all off under `prefers-reduced-motion`.
