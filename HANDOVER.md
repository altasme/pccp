# HANDOVER: PCCP Website (Phase 1, public bilingual site)

Date: 2026-12-21 · Spec version: PCCP_CLAUDE_v1 (2026-12-21) · Preview URL: https://pccp-website.vanamaranto1.workers.dev (noindex, KV-backed, see section 2) · Live URL: none yet · Repo: https://github.com/altasme/pccp (branch `claude/affectionate-turing-3i3yqs`, no pull request opened)

## 1. Delivered

**Routes (each prerendered in `/en/` and `/pl/`, 63 pages in total including 404s and the language gate at `/`):**
Home, About (overview, mission and vision, goals, history, leadership), Membership (overview, apply), Trade and Investment (index plus 5 pages), Events and Activities, News (list with category filter, search, pagination, plus 12 articles), Contact, Privacy, branded 404 in both languages.

**Carried over from the legacy pccp.ph (all of it recorded in `docs/CONTENT_INVENTORY.md`):** logo, overview, promise, two mission statements and 4 goals (with the Polish published on the old site), 3 leaders with portraits, 3 membership categories and 4 published membership benefits (with Polish), 12 news posts with all photos, address, info@pccp.ph, LinkedIn and Instagram links. Old URLs redirect (`docs/REDIRECTS.md`).

**Added by this build:** bilingual routing and switcher, animated Warsaw to Manila hero map with live clocks, history timeline built only from PCCP's own news, news filtering, SEO (canonical, hreflang, Open Graph images, JSON-LD), sitemap, security headers, generated OG images.

**Placeholders still on screen (keys per spec section 2.1):**
| ID | Where | Closed by |
|---|---|---|
| PH-03 | About: vision (the two mission statements are real) | PCCP approves a vision |
| PH-06 | Leadership cards without a photo (none today: all 3 have portraits) | n/a unless leaders are added |
| PH-07 | Membership: eligibility and fee per category | PCCP supplies terms |
| PH-08 | 5 Trade and Investment pages (intro plus placeholder body) | PCCP supplies page content |
| PH-12 | Privacy page: "Draft, pending approval" banner | PCCP approval |
| PH-13 | Polish notice on English-only articles and pages | Native-reviewed Polish |
Hidden, not placeholders: partner logos (PH-11, no permission seen), phone (PH-09, see section 9), upcoming events (empty state, none published).

## 2. Run and deploy

```bash
npm install
npm run dev            # local
npm run build          # typecheck, prerender both locales, postbuild (sitemap, robots, _headers, _redirects, 404 pages)
npm run build:preview  # same, but noindex and Disallow all
npm run check          # typecheck, unit tests, dash check, dist check
npm run images         # regenerates optimized images from assets-src (gitignored, see below)
node scripts/make-og.mjs
node scripts/a11y.mjs  # axe on every route (serve dist on :4173 first)
```

Output folder: `dist/`. Hosting: **Cloudflare Workers with Static Assets** (`wrangler.jsonc`, worker `pccp-website`), as requested instead of Pages. The only Worker code is the membership application API (`worker/`); its one binding is the D1 database `DB`. There are no secrets. (Originally: Phase 1 has no Worker code, no bindings, no secrets.

**Current preview deployment is temporary.** `wrangler deploy` of static assets returned 401 inside the build session (the network proxy replaces the asset upload token). The preview therefore runs from `preview-worker/index.js`, which serves the files of `dist/` from Workers KV namespace `pccp-website-site` (deployed with `node scripts/deploy-preview-kv.mjs`, env `CLOUDFLARE_ACCOUNT_ID`). To go properly live: in the Cloudflare dashboard open Workers, `pccp-website`, Settings, Builds, connect `altasme/pccp`; build command `npm run build`, deploy command `npx wrangler deploy` (uses `wrangler.jsonc`, assets only). Then delete the KV namespace and the `preview-worker/` folder and `wrangler.preview.jsonc`. For production set `VITE_SITE_URL=https://pccp.ph` and do not set `VITE_PCCP_PREVIEW`.

Source images: `assets-src/` is gitignored (about 50 MB originals). The optimized output in `public/assets/img` and `src/content/image-manifest.json` is committed, so a build does not need it. `scripts/prepare-images.mjs` re-downloads originals from pccp.ph if they are missing.

## 3. Editing content

- Site facts, contact, CTA targets: `src/content/site.ts`. Setting `CONTACT.phone` renders the phone row.
- Pages: `src/content/pages/{about,history,leadership,membership,trade,privacy}.ts`. Fees render only when `fee` is set and `feeVisible` is true.
- News: `src/content/news.ts`. Add an object (slug, date, category, title, excerpt, body, images), put the photos under `assets-src/news/<slug>/`, run `npm run images`, `node scripts/make-og.mjs`, add a redirect only if the slug had an old URL. Polish fields stay `null` until a translation is approved, then set `translationPl: "approved"`.
- UI strings: `src/i18n/locales/{en,pl}/*.json`. Keep both languages in step (a test enforces key parity).
- Placeholders disappear automatically when the content field is filled.

## 4. Upgrade map (Phase 2, not built)

`CONTENT_SOURCE` in `site.ts` is `static`; `getContent.ts` is async so a database source needs no component changes. `FORMS_MODE` and `COMMERCE_MODE` are off. Phase 2 (D1, admin, authentication, email) is a separate scope. Authentication will not use WorkOS (client decision); the provider is to be chosen at Phase 2 kickoff. No admin, login, API or form code exists in `dist/` (checked by `scripts/check-dist.mjs`).

## 5. Draft content awaiting approval

- **All Polish UI text** is a draft by the build assistant: `src/i18n/DRAFT_PL.md` (regenerate with `node scripts/draft-pl.mjs`). Includes the Polish Open Graph headline "Łączymy Polskę i Filipiny." and the shorter navigation labels.
- **Privacy Policy** (`privacy.ts`, English only): written fresh because the old site's text was a generic German template. Needs PCCP and legal review.
- **Timeline**: dates come from PCCP's own posts; Batangas and the parliamentary meeting are labelled "reported" because exact meeting days were not stated.
- **Membership benefits** (4 lines) are shown as "published by PCCP". They sat under a mislabeled "Goals" heading on the old Membership page; PCCP should confirm they are intended as member benefits.
- **Six "What PCCP does" cards** on Home are summaries of PCCP's published goals and overview, not new claims.
- English news text was normalized: dashes and emoji removed per the style rule.

## 6. Launch status

| Gate | Status |
|---|---|
| G1 official logo | Closed: `Kopia-2025-logo.jpg` from the old site (red measured at #D61B39). Please confirm it is the current logo and supply a vector file. |
| G2 contact channel | Closed: info@pccp.ph (mailto CTAs). Phone intentionally hidden (section 9). |
| Other gates | Domain control for pccp.ph cutover (not yet done), Privacy approval, Polish review. |

**Contrast ratios (computed, WCAG 2.1):** navy on white 14.37; white on navy 14.37; white on deep navy 17.04; white on red #D61B39 5.15; red on white 5.15; slate on white 6.26; slate on warm 5.84; gold #B99A62 on deep navy 6.38 and on navy 5.38 (dark surfaces only; 2.67 on white so never used as text there); gold-ink on white 5.76. Red on navy (2.79) and red on deep navy (3.31) fail for text, so red is never used for text on navy (decoration and large filled buttons only).

**Verification actually run in this build:**
- `tsc --noEmit` clean; `vite-react-ssg build` passes (63 pages); `npm test`: 21 tests pass (i18n parity, no dashes, unique slugs, membership never invents fees); `scripts/check-dashes.py`: 0 hits; `scripts/check-dist.mjs`: ok (all routes in both locales, one H1, canonical, hreflang with x-default, no raw i18n keys, no admin or API paths).
- axe-core (WCAG 2.0 and 2.1 A and AA rules) on all 63 routes at 1280 px: 0 violations after one fix (language switcher accessible names).
- Chromium: no horizontal overflow at 360, 768, 1280, 1440; no console errors on the home and membership pages at 360, 768, 1440; mobile menu opens.
- Live preview (Chromium against the deployed Worker): `/`, `/en/`, `/pl/`, news and apply pages load with no console errors or failed requests; language switch works; `/` gate lands on `/pl/` for a Polish-language browser profile; 301s for `/blog/`, `/services/` and an emoji-encoded old post URL resolve to the right new pages; unknown paths return 404 with the language-specific 404 page; `robots.txt` Disallow, `X-Robots-Tag: noindex` and the security headers are served. This check found and fixed one bug (the CSP blocked inlined fonts; `font-src` now allows `data:`).
- JavaScript budget: about 137 KB gzip total entry JS (limit 150 KB).

**Not verified (do these before launch):** real iPhone and Android devices, Safari and Firefox, keyboard-only walkthrough of the dropdowns and lightbox, Lighthouse and measured LCP/CLS, widths 390, 430 and 1920, the remaining old-URL redirects on the live host (only the three above were tried), PL page review by a native speaker, screen reader pass.

## 7. Analytics

Cloudflare Web Analytics is wired but inactive: set `ANALYTICS.cloudflareBeaconToken` in `site.ts` (token from the Cloudflare dashboard, Web Analytics). Events are emitted as DOM `pccp:event` and carry no personal data. CSP already allows the beacon host.

## 8. Accounts and infrastructure (pointers only)

Cloudflare account that hosts the preview: the one the API credential belongs to (Workers: `pccp-website`; KV namespace: `pccp-website-site`). The credential is injected by the build environment and is not in the repo. GitHub: `altasme/pccp`. The Default build environment was given network access to `pccp.ph` and `www.pccp.ph` to read the old site.

## 9. Known limitations and source conflicts

1. **Root language gate:** `/` is a static page that redirects by saved or browser language. The spec's server-side 302 by Accept-Language needs edge code (Phase 2 or a small Worker); search engines see `/` with canonical `/en/`.
2. **Workers, not Pages:** per the client instruction. KV preview is a temporary workaround (section 2).
3. **Register button and application form (scope change, 2026-12-21):** the old site sent "Register" to a Google Form. At the client's request the website now has its own membership application form, replacing that Google Form (`CTA.externalApplicationForm` is now `null`). This departs from the spec, which forbids PII forms and any backend in Phase 1: the form collects personal data and posts to a Worker endpoint that stores it in Cloudflare D1. See item 26 in section 10.
4. **Phone withheld:** the old contact page showed +1 646 and +1234567890, which look like template text. Not published until PCCP confirms.
5. **News published statically** in Phase 1 (12 real posts), with Polish missing so the English fallback and notice show.
6. **Old About and Contact pages** were builder lorem ipsum, not carried over. Old Privacy and Legal Notice were generic templates, replaced by a draft.
7. **Partner logo** (PAIH appears on the old site) is not shown until PCCP confirms permission.
8. **ALTAVENTURES credit** is plain text because no URL was supplied.
9. **CSP uses `unsafe-inline`** for scripts and styles (prerender embeds hydration data and JSON-LD). Hash-based CSP is a later hardening step.
10. **Font fallbacks** use approximate metric overrides; CLS not measured.
11. `npm audit` reports advisories in dev dependencies; not reviewed.
12. Per-article OG images are generated from the first photo; no alt text is attached to OG images (not applicable).
13. **Design:** photo-led and modern (see `DESIGN.md`). Headings use Manrope and text uses Inter, as the spec pins. An earlier serif "credential letterhead" direction was replaced after review because it read as over-styled.
14. **Hero video:** supplied by PCCP as `pccp.webm` (1080p, 34 s, 15.8 MB, with an audio track). Re-encoded without audio to `public/assets/video/hero-1080.mp4` (about 5 MB, desktop) and `hero-720.mp4` (about 2.6 MB, screens up to 900 px wide), with `hero-poster-1280.webp` taken from the first frame. The footage shows third-party billboards in the Manila shots; **PCCP must confirm it has the licence to use the footage** (spec section 12). The video mounts only when motion is allowed and the connection is not 2g or save-data; the poster is the LCP image; a pause button is always present. Configure in `HERO_VIDEO` in `src/content/site.ts`.
15. **Design review:** the direction tooling was unreachable from the sandbox, so there was no independent design review; the client reviewed the preview and steered it. Checks run: type-check, unit tests, axe on 63 routes, `npm run nav-check` (clicks every internal link), dash and build-output checks.
16. **Client-side navigation:** in-app links must not end in a slash (`routePath` in `src/lib/locale.ts`), because the static loader manifest keys have none. `npm run nav-check` guards this.

## 10. Next steps

1. PCCP reviews content (section 5), supplies vision, membership terms, Trade page content, phone (if any), approved Privacy text.
2. Native Polish review of `DRAFT_PL.md`.
3. Connect Workers Builds, remove the KV workaround, point pccp.ph (needs DNS control), add the Analytics token.
4. Run the not-verified checks in section 6 on real devices.
5. Decide Phase 2 scope (admin, content editing, membership applications) and an authentication provider.

17. **First-impression pass (2026-12-21).** Home now opens with a once-per-session logo curtain (`.intro-curtain`, set by the head script in `index.html` via `sessionStorage`), a word-by-word headline reveal (`RiseWords`), a drawn Warsaw to Manila route line with live city times (`HeroRoute`, `useCityTimes`), a two-countries band, a horizontal photo reel and a red closing band. Inner pages share bigger title bands with a slow photo zoom, and every page except Home ends with a footer call to action. All motion is disabled under `prefers-reduced-motion`. The seven stills in `public/assets/stills/` are frames taken from the supplied footage, so the licence confirmation in item 14 covers them too. The Polish copy for `home.cities.*` is draft and listed in `src/i18n/DRAFT_PL.md`.

18. **Home restructure (2026-12-21).** To stop Home reading as a news site, the milestones block and the horizontal photo reel were removed. The six areas of work are now a large typographic index, and recent news is a quiet text-only list of three dated headlines. Milestones still live on the History page.

19. **One membership (2026-12-21).** The client confirmed PCCP offers a single membership, which is corporate and has no other name. The site shows it simply as "Membership" (Polish: "Członkostwo"), described as for companies and organizations, with no category choice; the Individual and Institutional Partner categories, their menu and footer links, and the category picker on the Apply page were removed. The Polish wording is draft. On desktop the logo is the Home link and the "Home" menu item shows only in the mobile menu, so the longer Polish menu fits on one line.

20. **Hero slideshow (2026-12-21).** At the client's request the hero video was replaced by a slideshow of seven images the client supplied (originals in `assets-src/hero/`, served from `public/assets/hero/slide-N-{900,1672}.webp`, order and list in `HERO_SLIDES` in `src/content/site.ts`). Each slide shows for 4 seconds with a crossfade and a slow zoom and drift; thin bars at the top right track the sequence. By client decision there is no pause control, which falls short of WCAG 2.2.2 (Pause, Stop, Hide); the slideshow holds still under `prefers-reduced-motion` and while the tab is hidden. The video files were removed from `public/` (they remain in git history). The client supplied seven images; the fifth was removed on 2026-12-21 because its screen names "Maciej Kurjański, PCCP Vice-chairman", and the client confirmed that the current Vice Chairman is Maciej Mikurda. Six slides remain. The images also look retouched; the spec allows only licensed or client imagery and no AI-generated imagery, so PCCP should confirm their origin.
21. **Home speaks to the prospective member (2026-12-21).** Home copy is in the second person ("your company"), in both languages; the Polish is draft (`src/i18n/DRAFT_PL.md`). The six areas of work are the chamber's published goals, reworded as what a member can do; no new claims were added. The intro facts (launch date and venue, ZBH Manila and the Polish Embassy, Intramuros address) come from the launch news story and the contact details. The Warsaw and Manila clock band was removed from Home (the clocks remain in the footer). The flag still was removed from the intro, and the closing band now uses a launch photograph.
22. **Leadership portraits unified (2026-12-21).** The three supplied portraits had different grounds (light grey, a blue circle, a white cut-out). `scripts/unify-portraits.py` puts each on the same light ground with the same 4:5 framing (`assets-src/people-unified/`); faces are not retouched. `npm run images` uses these files when present. They are shown in full colour. Higher resolution portraits on a plain ground from PCCP would still be better, and Mr Mikurda's source is cut by its circle at the shoulders.
23. **Client photographs and closing band (2026-12-21).** Fourteen photographs supplied by the client are in `assets-src/gallery/` and served from `public/assets/img/gallery/` (`npm run images` includes them). They illustrate the inner page title bands, the areas of work on Home and the closing band. They carry no captions because the client did not say which event each shows. One supplied photo was not used: its screen reads "Address by Maciej Kurjański, PCCP Vice-chairman", 28 November 2024, which conflicts with the leadership data (Vice Chairman Maciej Mikurda); the launch news story also names "Maciek Kurjański" among the chamber's leadership. The client confirmed on 2026-12-21 that the current Vice Chairman is Maciej Mikurda, as the leadership data says; the launch news story is left as published. The red closing band was replaced by one shared closing section (`ClosingBand`): a full-bleed photograph of the PCCP community under a navy scrim, shown on every page except Contact, Privacy and Apply.
24. **Trade & Investment copy (2026-12-21, draft for PCCP approval).** The five subpages now have full copy in place of the PH-08 placeholder: an opening statement, four ways the chamber can help, three audiences, related news and links to the other subpages. It is written to persuade a prospective member, but every factual statement comes from what PCCP has published: its goals, the four membership benefits, its cooperation with the Polish Embassy, PAIH and local chambers, and the Batangas City and Malolos delegations in its news. The only general fact added is that Poland is a member of the European Union. No figures, market statistics or new services were added. The copy is in `src/i18n/locales/*/trade.json` (`page.<slug>.*`); the Polish is draft. PCCP should approve it before launch.
25. **About and Membership polish (2026-12-21).** About: the grey boxes became a ruled register under a photograph, and "Explore more about PCCP" is a row of four photo links on a light ground (it no longer runs into the dark closing band). Mission and Vision: the mission statements are a numbered list in large type; the vision placeholder sits in its own band. Goals: numbered, in large type. Leadership: the extra Contact button was removed (the closing band already invites contact). Membership: "Why your company should join", a photo beside the numbered benefits ("What membership gives your company", still marked as published by PCCP), and a three-step "Joining takes three steps" section built from the Apply page copy. The Polish wording is draft.
26. **Membership application form and payment screen (2026-12-21, scope change).** PCCP's Google Form is replaced by a form on the Apply page (`/en/membership/apply/`, `/pl/membership/apply/`). Its questions follow the Google Form the client supplied; the membership types and fee were set by the client the same day: **three types at one fee of PHP 30,000**: Corporate Member (companies and organizations), Individual Member (entrepreneurs and professionals) and Institutional Partner (chambers, associations and government bodies). The Membership page shows the three types under the one fee.
    - **Steps:** (1) Membership: the fee and the type; (2) Your details: about you, then your company, business or institution (labels adapt to the type; organization and registration number are optional for individuals, registration number and TIN for institutions), and an optional main contact person (not offered to individuals); (3) Your motivation: the Google Form's three questions, with character counts; (4) Review and submit: every answer with Edit links, then the fee commitment, the declaration and consent under the Privacy Policy. Answers are kept in the browser tab (session storage) so a reload does not lose them. Copy: `scripts/i18n/form_copy.py` (key `membership:form.*`); the Polish is draft.
    - **Payment screen (5):** after submission the applicant gets a reference (`PCCP-` and 8 characters), the amount, and PCCP's bank details from the Google Form (BDO account, SWIFT, branch) with copy buttons and a print view, plus a short form to report the transfer (date, bank transaction reference, payer name). The report is recorded against the application (`payment_status = 'reported'`). Payment is by bank transfer only, by client decision (2026-12-21); there is no online card or GCash payment. Adding one later would need PCCP's own payment gateway account (for example PayMongo or Maya). PCCP confirms payments itself, in the admin panel later.
    - **How it works:** one set of rules in `src/lib/membership-form.ts` is used by the form and the API (`worker/api.ts`), so they cannot disagree. Without JavaScript all steps show as one form that posts normally; the Worker redirects back and the page shows the bank details.
    - **Storage:** `POST /api/membership-applications` stores the application in the D1 database `pccp-website` (id `6dceee2d-4bce-4230-80ff-417f59dbac1c`), table `membership_applications`, with `status = 'new'` and `payment_status = 'awaiting'`; it returns the reference and a one-time token. `POST /api/membership-applications/payment` accepts a payment report only with that token (only its SHA-256 hash is stored). There is no endpoint that reads applications back. Schema: `migrations/0001_membership_applications.sql` then `0002_membership_types_and_payment.sql`, which rebuilds the table and **keeps existing rows**; both are recorded in D1's `d1_migrations` table, so `npx wrangler d1 migrations apply pccp-website --remote` will not re-run them. **The admin panel is not built**; until it is, read applications in the Cloudflare dashboard (D1, `pccp-website`, Console) or with `npx wrangler d1 execute pccp-website --remote --command "SELECT reference, created_at, membership_type, full_name, organization, payment_status FROM membership_applications ORDER BY created_at DESC"`.
    - **Incident, 2026-12-21:** while changing the schema, the table was dropped while it held one application (reference PCCP-61400537, submitted 09:39 UTC, a test by Altaventures). It was restored within minutes with D1 Time Travel and carried into the new schema by migration 0002, where it is marked as a version 1 submission. No data was lost. Schema changes now go only through migrations that copy existing rows.
    - **Abuse protection:** a hidden honeypot field, a minimum fill time, a same-origin check, a 40 KB body limit and five applications per hour per connection (by a daily-rotating SHA-256 hash of the IP; the IP itself is not stored). Cloudflare Turnstile is not added yet; add it if spam appears.
    - **Notifications:** none, by client decision: PCCP is not emailed when an application arrives. Alerts are to come with the admin panel. Until then, check the table for rows with status `new` or payment status `reported`.
    - **Open for PCCP:** what happens to the fee if the Board declines an application (refund policy), and whether the fee is annual. The site states neither.
    - **Privacy:** the Privacy Policy draft (now draft 3) lists what the form and the payment report collect, that Cloudflare stores it, and the session storage. Retention and the legal basis are still for PCCP and its counsel to confirm.
    - **Tests:** `tests/membership-form.test.ts` (validation per type, storage, the token-protected payment report, bot traps, the origin check, the no-JavaScript redirect). The whole flow, including a reload mid-way and the payment report, was also run in a browser against the built site.
27. **Language picker as flags (2026-12-21).** The EN and PL buttons in the header, mobile menu and footer are now the United Kingdom and Polish flags (inline SVG), with the language name kept for screen readers and as a tooltip. The current language has a ring.
28. **Copy generator in the repo.** The script that writes every `src/i18n/locales/*/*.json` file is now `scripts/i18n/i18n_gen.py` (with `trade_copy.py` and `form_copy.py`). Edit copy there, run `python3 scripts/i18n/i18n_gen.py`, then `node scripts/draft-pl.mjs`.
