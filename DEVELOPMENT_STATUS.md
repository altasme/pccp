# Development status

Updated 2026-12-21.

| Milestone | State |
|---|---|
| Audit | Repo was empty; legacy site audited into `docs/CONTENT_INVENTORY.md` |
| Foundation (tokens, fonts, i18n, routing, content layer) | Done |
| Pages (all spec routes, both locales) | Done, 63 prerendered pages |
| SEO (canonical, hreflang, OG images, JSON-LD, sitemap, robots, headers, redirects) | Done |
| Accessibility | axe-core: 0 violations on 63 routes; manual keyboard and screen reader pass not done |
| Tests | 21 unit tests pass; dist and dash checks pass |
| Preview deployment | Deployed as a KV-backed Worker (temporary); live smoke test run, one CSP bug found and fixed |
| Production cutover | Not started (needs DNS control, content approvals) |

Open risks are listed in `HANDOVER.md` section 9. Nothing here is marked complete without the check named in `HANDOVER.md` section 6.
