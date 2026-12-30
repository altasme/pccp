// Post-build step: 404 pages, sitemap, robots, headers, redirects, manifest. Runs after vite-react-ssg build.
import { existsSync, copyFileSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { withHeroPreload } from "../shared/hero-preload.mjs";

const DIST = "dist";
const PREVIEW = process.env.VITE_PCCP_PREVIEW === "1";
const SITE = (process.env.VITE_SITE_URL || "https://pccp.ph").replace(/\/$/, "");

// 0. Preload the first hero photo on the Home pages (shared/hero-preload.mjs explains why it is not in the head manager).
for (const p of ["en", "pl"]) {
  const f = join(DIST, p, "index.html");
  if (existsSync(f)) writeFileSync(f, withHeroPreload(readFileSync(f, "utf8")));
}

// 1. 404 pages (Workers Static Assets "404-page" handling serves the nearest 404.html).
for (const p of ["404", "en/404", "pl/404"]) {
  const src = join(DIST, p, "index.html");
  if (existsSync(src)) copyFileSync(src, join(DIST, p + ".html"));
}

// 2. Sitemap with hreflang alternates. Excludes 404 and the language gate "/".
function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (name === "index.html") out.push(full);
  }
  return out;
}
const routes = walk(DIST)
  .map((f) => "/" + relative(DIST, f).split(sep).slice(0, -1).join("/"))
  .map((r) => (r === "/" ? "/" : r + "/"))
  .filter((r) => /^\/(en|pl)\//.test(r) && !/\/404\/$/.test(r));
// A page whose canonical points elsewhere (an untranslated article in /pl/ points at /en/) is left out of the sitemap
// and out of the hreflang set, matching the tags in its own head.
const selfCanonical = (r) => {
  const html = readFileSync(join(DIST, r, "index.html"), "utf8");
  const m = html.match(/<link[^>]*rel="canonical"[^>]*href="([^"]+)"/);
  return !m || new URL(m[1]).pathname === r;
};
const indexable = routes.filter(selfCanonical);
const set = new Set(indexable);
const urls = indexable.sort().map((r) => {
  const rest = r.replace(/^\/(en|pl)/, "");
  const alts = ["en", "pl"]
    .filter((l) => set.has(`/${l}${rest}`))
    .map((l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${SITE}/${l}${rest}"/>`);
  if (set.has(`/en${rest}`)) alts.push(`    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}/en${rest}"/>`);
  return `  <url>\n    <loc>${SITE}${r}</loc>\n${alts.join("\n")}\n  </url>`;
});
writeFileSync(
  join(DIST, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join("\n")}\n</urlset>\n`,
);

// 3. robots.txt
writeFileSync(
  join(DIST, "robots.txt"),
  PREVIEW ? "User-agent: *\nDisallow: /\n" : `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${SITE}/sitemap.xml\n`,
);

// 4. Security headers. CSP allows inline scripts because prerendered pages embed hydration data and JSON-LD.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:", // blob: shows the chosen payment receipt before it is sent
  "font-src 'self' data:",
  "connect-src 'self' https://cloudflareinsights.com",
  // 'self' (not 'none'): the admin's form builder shows the Apply page in a frame on the same site.
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");
writeFileSync(
  join(DIST, "_headers"),
  `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: SAMEORIGIN
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Strict-Transport-Security: max-age=31536000
  Content-Security-Policy: ${csp}
${PREVIEW ? "  X-Robots-Tag: noindex, nofollow\n" : ""}
/assets/*
  Cache-Control: public, max-age=31536000, immutable
/brand/*
  Cache-Control: public, max-age=86400
`,
);

// 5. Redirects from the legacy WordPress site. Old slug (as published) to new slug.
const E = "%f0%9f%87%b5%f0%9f%87%b1-";
const posts = {
  "poland-philippines-economic-ties-in-the-spotlight-on-money-talks": null,
  "pccp-meets-with-polish-parliamentary-representatives": null,
  "pccp-facilitated-polish-delegation-visits-batangas-city-to-explore-business-and-investment-opportunities": null,
  "strengthening-polish-philippine-business-ties-pccp-delegation-visits-malolos-bulacan": null,
  "president-nawrockis-historic-visit-to-the-philippines-a-proud-moment-for-pccp": null,
  "celebrating-the-launch-of-the-polish-chamber-of-commerce-in-the-philippines-pccp": null,
  "poland-1st-ever-international-bazaar-foundation": null,
  "poland-philippines-it-business-summit-2025": null,
  "polish-street-food-culture-at-bgc-days-2023-poland-corner": null,
  [E + "polish-community-gathering-in-manila"]: "polish-community-gathering-in-manila",
  [E + "polish-national-day-celebration"]: "polish-national-day-celebration",
  [E + "50th-anniversary-of-philippine-polish-diplomatic-relations"]: "50th-anniversary-of-philippine-polish-diplomatic-relations",
};
const lines = [];
const both = (from, to) => lines.push(`${from} ${to} 301`, `${from}/ ${to} 301`);
both("/blog", "/en/news/");
both("/blog/page/2", "/en/news/?page=2");
both("/services", "/en/membership/");
both("/about", "/en/about/");
both("/contact", "/en/contact/");
both("/subpage", "/en/");
both("/website-under-construction", "/en/");
both("/legal-notice", "/en/privacy/");
both("/privacy", "/en/privacy/");
both("/category/events", "/en/events/");
both("/category/announcements", "/en/news/");
both("/author/pccpph-admin", "/en/news/");
both("/pl/services", "/pl/membership/");
for (const [old, slug] of Object.entries(posts)) {
  const target = slug ?? old;
  const variants = new Set([old, old.replace(/%[0-9a-f]{2}/g, (m) => m.toUpperCase()), decodeURIComponent(old)]);
  for (const v of variants) {
    both(`/${v}`, `/en/news/${target}/`);
    both(`/pl/${v}`, `/pl/news/${target}/`);
  }
}
writeFileSync(join(DIST, "_redirects"), [...new Set(lines)].join("\n") + "\n");

// 6. Web manifest
writeFileSync(
  join(DIST, "manifest.webmanifest"),
  JSON.stringify(
    {
      name: "Polish Chamber of Commerce in the Philippines",
      short_name: "PCCP",
      start_url: "/",
      display: "browser",
      background_color: "#ffffff",
      theme_color: "#142B45",
      icons: [
        { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      ],
    },
    null,
    2,
  ),
);
console.log(`postbuild: ${urls.length} sitemap urls, preview=${PREVIEW}`);
