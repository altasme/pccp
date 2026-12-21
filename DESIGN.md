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
- Full-bleed muted looping video, left-weighted navy gradient, headline anchored low and left, one action pair, and a quick-link bar (Membership, Trade, Events, News) along the foot. Poster is the LCP image and the fallback for reduced motion, data saver and slow links. A pause control is always present.

## Film grain
- A fractal-noise overlay (`.grain`) sits over the hero footage, stepped so it flickers like stock film. It is static on narrow screens and under reduced motion, and a lighter static version sits on inner-page title bands.

## Inner pages
- Title bands carry a real photograph on the right at large sizes (a strip below the text on phones). Cards are 10px white or light-grey blocks; Membership categories sit side by side; placeholders are quiet grey notes.

## Motion
- Gentle reveals and one hero entrance, all off under `prefers-reduced-motion`.

## First-impression layer
Once-per-session logo curtain, kinetic headline (words rise out of masks), route line between Warsaw and Manila with live clocks, two-countries split band, horizontal photo reel, red closing band, and a footer call to action on every inner page. Large Manrope display type, generous section spacing, real photography only. No seals, ornaments or glow.

## Registers, not cards (polish pass, 2026-12-21)
Lists of things PCCP does or offers are ruled typographic registers: a 2px navy top rule, hairline row dividers, large Manrope titles with the description in a second column (Home work index, Trade index, About links, Membership benefits and categories, Contact details). Card grids remain only for news and event items, which carry photographs. Dropdown items use a tint for hover and current page, never a one-sided bar. Selection, caret, scrollbar and clock numerals are themed from the palette.
