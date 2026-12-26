# Development status

Updated 2026-12-26.

| Milestone | State |
|---|---|
| Audit | Repo was empty; the legacy site was audited into `docs/CONTENT_INVENTORY.md` |
| Foundation (tokens, fonts, i18n, routing, content layer) | Done |
| Public pages, both languages | Done: 63 prerendered pages |
| SEO (canonical, hreflang, OG images, JSON-LD, sitemap, robots, headers, 98 redirects) | Done; redirects verified on the preview |
| Accessibility | axe-core 0 violations on 63 pages; automated keyboard pass done; screen reader pass not done |
| Membership application, payment screen, pay later | Done (client scope change); verified locally and on the live preview |
| Admin panel | Done (client scope change); verified locally end to end; live sign-in screen checked |
| Tests | 48 unit and API tests pass; build-output and dash checks pass |
| Performance | Lighthouse mobile 83 to 89 on the preview; simulated LCP 3.7 to 4.3 s against a 2.5 s target |
| Preview deployment | KV-backed Worker (temporary), same routing code as production |
| Production cutover | Not started: needs DNS control, Workers Builds, content approvals |

Open items and the verification record are in `HANDOVER.md` sections 6, 7 and 10. Nothing here is marked done without the check named there.
