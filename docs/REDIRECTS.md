# Redirects from the legacy pccp.ph

Generated into `dist/_redirects` by `scripts/postbuild.mjs` (301s). Source of the old URLs: the legacy sitemaps.

| Old URL | New URL |
|---|---|
| `/blog/` | `/en/news/` |
| `/blog/page/2/` | `/en/news/?page=2` |
| `/services/` (the legacy Membership page) | `/en/membership/` |
| `/about/`, `/contact/` | `/en/about/`, `/en/contact/` |
| `/subpage/`, `/website-under-construction/` | `/en/` |
| `/legal-notice/`, `/privacy/` | `/en/privacy/` |
| `/category/events/` | `/en/events/` |
| `/category/announcements/`, `/author/pccpph-admin/` | `/en/news/` |
| `/pl/services/` | `/pl/membership/` |
| each of the 12 post URLs `/<slug>/` | `/en/news/<slug>/` (and `/pl/<slug>/` to `/pl/news/<slug>/`) |

Three old posts had a Polish flag emoji prefix in the slug (`/%f0%9f%87%b5%f0%9f%87%b1-...`). Redirects exist for the lower-case encoded, upper-case encoded and literal forms. The new slugs drop the emoji.

Not yet verified on the live host: whether Cloudflare matches the encoded forms as written. Test each emoji URL after the pccp.ph cutover.
