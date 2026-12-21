# DESIGN: PCCP (photo-led, modern)

**Thesis:** real photography does the work. A white ground, one confident sans-serif, deep navy for emphasis, red only for actions. No ornament, no decorative patterns, no seals.

## Color
- Navy `#142B45` (bands, headings), deep navy `#0B1D30` (hero, footer), white `#FFFFFF` and `#F4F6F9` grounds, hairline `#D5DCE5`, slate text `#4D5D6E`.
- Red `#D61B39` is the action color. White on red measures 5.15:1.

## Type
- Headings: Manrope variable, weights 700 to 800, tight tracking. Text and UI: Inter variable. (Matches the spec's pinned pair.)
- Meta text (dates, positions, captions) is plain 14px semibold slate. No small-caps labels, no eyebrows.

## Shape
- 6px controls, 10px cards and photos, 1px hairlines. Soft shadow on hover only.

## Layout
- 1280px container, generous section spacing, two-column text and photo pairs, three-column cards, one full-bleed photo section at the close.

## Hero
- Full-bleed muted looping video, left-weighted navy gradient, headline anchored low and left, one action pair. Poster is the LCP image and the fallback for reduced motion, data saver and slow links. A pause control is always present.

## Motion
- Gentle reveals and one hero entrance, all off under `prefers-reduced-motion`.
