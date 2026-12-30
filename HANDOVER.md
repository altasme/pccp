# HANDOVER: PCCP Website · Phase 1 with the membership form and admin panel

**Built by:** ALTAVENTURES Business Development Services
**Handover date:** 2026-12-26 · **Spec version built:** PCCP_CLAUDE_v1 (2026-12-21), with the client-approved scope changes in section 9
**Preview URL:** https://pccp-website.vanamaranto1.workers.dev (noindex) · **Live URL:** not live: the pccp.ph cutover is open (section 7) · **Repo:** https://github.com/altasme/pccp (`main`)

The full history of decisions and changes made during the build is in `docs/DECISIONS.md`. This file describes the site as it is now.

## 1. What was delivered

**Public website, English and Polish, 63 prerendered pages** (`/en/...` and `/pl/...`, plus the language gate at `/` and branded 404 pages):
Home; About (overview, mission and vision, goals, history, leadership); Membership (overview, apply); Trade and Investment (overview and 5 pages); Events and Activities; News (list with category filter, search and pagination, 12 articles); Contact; Privacy; 404.

**Membership application with payment screen** (`/en/membership/apply/`): four steps (membership type, details, motivation, review), then the payment screen with PCCP's bank details. Three membership types at one fee of PHP 30,000. Applications are saved in the database before payment, so applicants can pay later with a personal payment link. Bank transfer only. The site sends no email.

**Admin panel at `/admin`:** Dashboard; Website (every text in both languages and every image, page by page, published with one click); Membership (applications, decisions, payment status, notes, history, CSV export, and the application form builder: add, reword, reorder or remove questions, steps and membership types by click or drag and drop, in English and Polish, with a live preview, autosaved drafts, undo, version history and one-click publish); News (post with photos, edit, hide and restore); Photos; Account (password and activity log).

**Carried over from the old pccp.ph:** logo, overview, mission statements, goals, leadership and portraits, membership benefits, 12 news posts with their photos, address, email, LinkedIn and Instagram. All 98 old URLs redirect to their new pages (`docs/REDIRECTS.md`).

**Placeholders still visible (spec section 2.1):**
| ID | Where | Closed by |
|---|---|---|
| PH-12 | Privacy page, both languages: "Draft, pending approval" banner | PCCP and its counsel approve the policy |
| PH-13 | Polish news pages: "not yet translated, English shown" notice | Approved Polish translations, entered in the admin |

**Hidden until PCCP supplies them** (each appears automatically once entered in the admin; nothing shows until then): the official vision statement, membership eligibility rules, leadership biographies, a fuller institutional history, a phone number, partner logos.

## 2. Run and deploy

```bash
npm install
npm run dev            # local development
npm run build          # production build: typecheck, prerender both languages, postbuild, admin app, Worker renderer
npm run build:preview  # same, marked noindex
npm run check          # typecheck, unit tests, dash check, build-output check
node scripts/a11y.mjs  # accessibility scan of every page (serve dist on port 4173 first)
npm run nav-check -- <base-url>                                   # clicks every internal link
npx wrangler d1 migrations apply pccp-website --local && npx wrangler dev --local   # whole site and admin with a local database
ADMIN_USERNAME=admin ADMIN_TEMP_PASSWORD='...' CLOUDFLARE_ACCOUNT_ID=... npm run admin:seed   # create an admin or reset a forgotten password
```

- **Hosting:** Cloudflare Workers with Static Assets, worker `pccp-website` (`wrangler.jsonc`). Output folder `dist/`. Bindings: D1 database `DB` (`pccp-website`, id `6dceee2d-4bce-4230-80ff-417f59dbac1c`) and R2 bucket `MEDIA` (`pccp-website-media`). No secrets: admin passwords are stored only as PBKDF2 hashes.
- **Database migrations:** `migrations/0001` to `0003`; the last, `0003_admin_panel.sql`, was applied to the live database on 2026-12-22. Preview and production share this one database until production is set up separately (section 10).
- **The current preview deployment is temporary.** In the build environment `wrangler deploy` could not upload static assets (401), so the preview serves `dist/` from the Workers KV namespace `pccp-website-site` through `preview-worker/index.js`, which runs the same routing code as production (`worker/serve.ts`). Deploy it with `node scripts/deploy-preview-kv.mjs`. **To go live properly:** in the Cloudflare dashboard open Workers, `pccp-website`, Settings, Builds and connect `altasme/pccp` (branch `main`); build command `npm run build` with the variable `VITE_SITE_URL=https://pccp.ph` (do not set `VITE_PCCP_PREVIEW`); deploy command `npx wrangler deploy`. Then delete the KV namespace, `preview-worker/` and `wrangler.preview.jsonc`.
- **Rollback:** website content: Admin, Website, version history, Restore. Code: redeploy an earlier commit (Workers, Deployments, Rollback in the dashboard once Builds is connected). Database: D1 Time Travel restores any point in the last 30 days (`npx wrangler d1 time-travel restore pccp-website --timestamp=...`).

## 3. Where to edit content

- **PCCP, no code:** the application form's questions, steps, membership types and the membership fee (Payment tab) in Admin, Membership, Application form (published with one click; applications keep the questions as they were asked). The admin panel at `/admin` also holds all page text in English and Polish, all images (including the separate tall phone photos for the hero), leadership, goals, history milestones, membership types, the fee as shown, eligibility, benefits, contact and bank details, privacy sections, news posts and applications. Edits are drafts until **Save and publish**.
- **Developer only:** page layouts, the analytics token, redirects (`scripts/postbuild.mjs`), and the built-in copy (`scripts/i18n/i18n_gen.py`, then `node scripts/draft-pl.mjs`).
- **Admin, Account (services and upgrades):** the domain, the next renewal date and price, and the upgrade list with prices are set in `admin/src/account/plan.ts` (set `renewalDate`, for example "2027-11-25", once known; it shows "To be confirmed" until then). Each Upgrade button opens a pop-up to contact ALTAVENTURES by WhatsApp (with a message about that upgrade ready to send) or Viber on +63 921 283 6683. Nothing is ordered or charged in the admin.
- **Recommended image sizes** for the admin: hero desktop 2560 × 1440 (16:9) and hero phone 1080 × 1920 (9:16), people kept near the centre; news, gallery and section photos 2000 × 1500 (4:3); leadership portraits 1600 × 2000 (4:5) on one plain light background; logo as SVG. Use original camera files, not photos saved from WhatsApp or Facebook.

## 4. Phase activation map

| Switch | Phase 1 spec | Now | Status |
|---|---|---|---|
| Content source | static files | static files until the first admin publish, then published content from D1, rendered at the edge | Done |
| Forms | email links | membership application stored in D1, payment report with an uploaded receipt (stored privately in R2) through a private link | Done (scope change) |
| Admin | absent | `/admin`, one role | Done (scope change) |
| Application form | fixed questions | edited in the admin form builder; each application stores the questions it answered | Done (scope change) |
| Site URL | preview | preview; set `VITE_SITE_URL=https://pccp.ph` at the cutover | Open |
| Email notifications | n/a | not built, by client decision | Not built |
| Analytics | Cloudflare Web Analytics | wired, token not set (`ANALYTICS.cloudflareBeaconToken` in `src/content/site.ts`) | Open |

## 5. Withheld, placeholder and draft content

- **Draft copy awaiting PCCP approval:** the Home copy written to the prospective member ("Your bridge between two markets." and the section texts), the six "what PCCP opens up" items (reworded from PCCP's published goals), the five Trade and Investment pages (built only from facts PCCP has published), the Membership page texts, the application form and payment screen texts, and the Privacy Policy (draft 3, English only).
- **Polish:** every Polish string is a draft written by the build assistant, 532 rows, listed in `src/i18n/DRAFT_PL.md`. It needs a native speaker's review.
- **Open content blockers:** vision, eligibility, biographies, history, phone and partner logos are hidden (section 1). The site states neither a refund policy if the Board declines an application nor whether the PHP 30,000 fee is annual.
- **Imagery to confirm:** the hero and gallery photos were supplied by the client. PCCP should confirm it owns or has licensed them. Several look retouched, and the spec allows no AI-generated imagery.

## 6. Verification record (checks actually run)

| Check | Command or method | Date | Result |
|---|---|---|---|
| Build | `npm run build` (production) and `npm run build:preview` | 2026-12-26 | Pass: 63 pages, 48 sitemap URLs |
| Type check | `tsc --noEmit` | 2026-12-26 | Pass |
| Unit and API tests | `npx vitest run`: form rules, application API, pay later, admin API on SQLite with every migration, content rules, hero preload | 2026-12-26 | 60 of 60 pass (adds the form builder's editing operations and its admin endpoints: draft, publish, refusal of a broken or stale form, restore) |
| End-to-end, local | Playwright against `wrangler dev`: application, pay later on a second device, admin sign-in, forced password change, publish, restore, news post with upload, CSV export | 2026-12-22 | Pass |
| Form builder, local | Playwright against `wrangler dev`: add and edit a question, autosave, live preview, publish; the public form then requires and shows the new answer; admin detail and CSV show it; drag and drop from the palette and between questions; undo and redo; Polish editing; phone layout | 2026-12-26 | Pass, no console errors |
| Accessibility, admin form builder | axe-core on the builder: overview, selected question and section, publish and history dialogs, preview, phone sheet | 2026-12-26 | 0 violations |
| End-to-end, live | Application, status, payment report and wrong-link refusal against the live preview; the test row was then deleted | 2026-12-26 | Pass |
| Accessibility | axe-core on all 63 pages (`scripts/a11y.mjs`) | 2026-12-26 | 0 violations |
| Keyboard | Playwright: skip link, tab order, visible focus at every stop, desktop dropdown (Enter, Tab, Esc), mobile menu focus trap and Esc | 2026-12-26 | Pass |
| Responsive | no horizontal overflow at 320, 360, 390, 430, 768, 1024, 1440 and 1920 px, English and Polish | 2026-12-24 to 26 | Pass |
| Full page sweep | every page at 390 and 1440 px: console errors, failed requests, broken images, missing alt text, duplicate ids, one H1, description and canonical | 2026-12-26 | Pass |
| Internal links | `npm run nav-check` on the live preview (every internal link clicked) | 2026-12-26 | 0 problems |
| Redirects | all 98 old pccp.ph URLs requested on the live preview | 2026-12-26 | 98 of 98 correct; re-check after the DNS cutover |
| Lighthouse mobile, live preview | Lighthouse 12, simulated slow 4G | 2026-12-26 | Home EN: performance 89, accessibility 100, best practices 100. Home PL 83, News 86, Membership 88, all with accessibility and best practices at 100. SEO 69 only because the preview is deliberately noindex. Simulated LCP 3.7 to 4.3 s (target 2.5 s), CLS 0 |
| JavaScript budget | gzip size of the entry bundle | 2026-12-26 | 147 KB (limit 150 KB) |
| Dash audit | `scripts/check-dashes.py` | 2026-12-26 | 0 |
| Placeholder sweep | `data-ph` in the built pages | 2026-12-26 | PH-12 and PH-13 only |
| Secrets | search of the repository and its full history | 2026-12-26 | None; the temporary admin password was never committed |
| Security headers | live responses | 2026-12-26 | CSP, HSTS, X-Frame-Options SAMEORIGIN with `frame-ancestors 'self'` (so the form builder's preview can show the Apply page; other sites still cannot frame it; the admin itself stays `frame-ancestors 'none'`), nosniff, Referrer-Policy, Permissions-Policy; immutable caching for assets |

**Not verified:** real iPhone and Android phones, Safari and Firefox, a screen reader pass, measured (field) LCP on the production host.
- **Admin on phones and tablets (2026-12-27):** every admin screen, the menu, dialogs and the form builder's question panel were checked at 320, 360, 390, 430, 768, 1024, 1280 and 1440 px: nothing is wider than the screen, and axe finds no issues on the phone screens. On phones the Website editor uses a page picker, and applications and the activity log show as cards.

## 7. Launch-integrity status

- [x] G1 logo: the old site's logo is used (red measured at #D61B39). PCCP should confirm it is current and supply an SVG.
- [x] G2 contact: info@pccp.ph; email buttons tested. Phone hidden until PCCP confirms one.
- [ ] G3 account ownership: owners of the pccp.ph registrar and DNS, the Cloudflare account and the GitHub repository to be recorded in section 8.
- [ ] G4 Privacy Policy and the application consent wording approved by PCCP.
- [ ] No invented content, confirmed at PCCP's review of the preview.
- [x] No default credentials or secrets in the repository. The admin's temporary password has been changed (2026-12-26).
- [ ] Polish reviewed by a native speaker.
- [ ] The four test applications in the database (submitted 2026-12-21 and 2026-12-22 during review) deleted in the admin before launch.

## 8. Accounts and infrastructure (owners and pointers only, never secrets)

| Service | Account owner | Notes |
|---|---|---|
| Domain registrar and DNS (pccp.ph) | to confirm with PCCP | needed for the cutover |
| Cloudflare | account `7ff766f9140a96dfb1c6fc2fa9d65d8a` (holder to confirm) | Worker `pccp-website`, D1 `pccp-website`, R2 `pccp-website-media`, KV `pccp-website-site` (temporary) |
| GitHub | `altasme` | repository `altasme/pccp` |
| Email sending, Turnstile, WorkOS | n/a | not used |

Administrators: one account, `admin`, with full access. Add or reset accounts with `npm run admin:seed`.

## 9. Known limitations, accepted risks, conflicts

- **Approved scope changes beyond the Phase 1 spec:** the membership application with D1 storage and a payment screen, pay later, and the admin panel with its own sign-in (no WorkOS, by client decision). See `docs/DECISIONS.md` items 26, 29 and 30.
- **Form builder limits:** no file-upload questions (they would need storage and screening); questions can be shown, made optional or reworded per membership type, but there is no other conditional logic; the payment screen's layout is fixed (its bank details and wording are edited in Website, Apply and payment; the fee in the builder's Payment tab, PHP 100 to PHP 1,000,000 in whole pesos, and each application keeps the fee it was charged). Publishing a form turns on edge rendering, as publishing website content does. Removing a question never deletes answers already received.
- **No email notifications**, by client decision: someone at PCCP must check the admin dashboard for new applications and reported payments.
- **The hero slideshow has no pause control**, by client decision, which falls short of WCAG 2.2.2 (Pause, Stop, Hide). It holds still for visitors who ask for reduced motion and while the tab is hidden.
- **Admin passwords** use PBKDF2-SHA256 at 100,000 iterations, the Workers maximum and below OWASP's current guidance; mitigated by login rate limiting and lockout. One role only.
- **The Content Security Policy** allows inline scripts and styles, which the prerendered pages need. A hash-based policy is a later hardening step.
- **React Router advisories** (`npm audit`: an open redirect and a ReDoS in path matching, with no fixed version in the range the prerender tool supports). The site calls no router redirects, and the edge renderer accepts only plain page paths (a locale and up to three short lowercase segments), so neither is reachable. Re-check when the prerender tool updates.
- **Preview and production share one database** until production is set up separately.
- **The language gate at `/`** redirects in the browser by saved or browser language; search engines see `/` with canonical `/en/`.
- **Untranslated Polish news pages** point their canonical at the English article and are left out of the sitemap, so search engines see no duplicate content.

## 10. Recommended next steps (for PCCP)

**Before launch**
1. Review the preview and approve the draft copy (section 5), including the Polish with a native speaker.
2. Approve the Privacy Policy with counsel; decide the refund policy and whether the fee is annual.
3. Supply what is hidden: vision, eligibility, biographies, a phone number if any, and an SVG logo.
4. Confirm ownership or licence of all supplied photos.
5. Delete the four test applications in the admin.
6. Connect Workers Builds and point pccp.ph at the Worker (needs DNS access); set the analytics token; check the 98 redirects again on pccp.ph.
7. Test the site and the application form on a real iPhone and Android phone.

**Later, optional**
- Email alerts to PCCP for new applications and payments, and a confirmation email to applicants.
- Online payment (card or GCash) through PCCP's own payment provider account.
- More admin roles (for example an editor who cannot see applications), scheduled news posts, a member directory.
- Separate production and preview databases.
