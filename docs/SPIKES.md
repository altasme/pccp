# Technical spikes and decisions

| Topic | Decision | Notes |
|---|---|---|
| Prerender | `vite-react-ssg` 0.9.3 | Prerenders both locales, `getStaticPaths` for articles, loader data as static JSON. Works with Vite 8. |
| Hosting | Workers Static Assets | Client instruction (Cloudflare Workers), not Pages. `not_found_handling: "404-page"` serves the nearest `404.html`. |
| Asset upload 401 | KV-backed preview Worker | Static Assets upload uses a session token that the build network proxy overwrites. Worker plus KV deploys fine. Production should use Workers Builds from GitHub. |
| Authentication (Phase 2) | WorkOS excluded | Client decision. Candidates to evaluate at Phase 2: Cloudflare Access for staff, or a self-built session on D1. Not built. |
| i18n | `react-i18next`, one instance per locale | `initAsync: false` so prerender output is complete; Polish plural forms supported. |
| Hero map | Static SVG of dots from `world-atlas`, projected with d3-geo at build time | Keeps about 30 KB of coordinates out of the JS bundle. |
| Images | sharp, WebP at 480, 960, 1600 | AVIF skipped to keep the pipeline simple; can be added later. |
| Locale detection | Client-side gate at `/` | Server 302 by Accept-Language needs edge code. |
| Bundle | Lazy route chunks, news data in its own chunk | Entry JS about 137 KB gzip. |
