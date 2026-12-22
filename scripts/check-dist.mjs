// Verifies the built output. Fails on missing routes, raw i18n keys, backend leftovers, or missing SEO tags.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const DIST = "dist";
const errors = [];
const fail = (m) => errors.push(m);
const page = (p) => join(DIST, p, "index.html");

const common = ["", "about", "about/history", "about/leadership", "membership", "membership/apply", "trade-investment", "events", "news", "contact", "privacy"];
for (const l of ["en", "pl"]) {
  for (const r of common) {
    const f = page(`${l}/${r}`);
    if (!existsSync(f)) { fail(`missing route /${l}/${r}`); continue; }
    const html = readFileSync(f, "utf8");
    if ((html.match(/<h1[\s>]/g) || []).length !== 1) fail(`/${l}/${r}: expected exactly one h1`);
    if (!/<link[^>]+rel="canonical"/.test(html)) fail(`/${l}/${r}: no canonical`);
    if (!/hreflang="x-default"/.test(html)) fail(`/${l}/${r}: no x-default hreflang`);
    if (!/<meta[^>]+name="description"/.test(html)) fail(`/${l}/${r}: no description`);
    if (/\b(?:common|home|about|membership|trade|events|news|contact|seo):[a-z]+\.[a-zA-Z.]+/.test(html.replace(/<script[\s\S]*?<\/script>/g, ""))) fail(`/${l}/${r}: raw i18n key in text`);
    if (/PH-\d\d/.test(html) && process.env.VITE_PCCP_PREVIEW !== "1" && process.env.CHECK_PH === "1") fail(`/${l}/${r}: placeholder present in production build`);
  }
  if (!existsSync(join(DIST, l, "404.html"))) fail(`missing ${l}/404.html`);
}
for (const f of ["404.html", "sitemap.xml", "robots.txt", "_headers", "_redirects", "index.html", "favicon.ico"]) {
  if (!existsSync(join(DIST, f))) fail(`missing ${f}`);
}
for (const bad of ["admin", "functions", "api", "cart", "checkout", "login", "account"]) {
  // The admin app (approved scope change, HANDOVER section 9) lives only at /admin, built by vite.admin.config.ts.
  if ((bad !== "admin" && existsSync(join(DIST, bad))) || existsSync(join(DIST, "en", bad)) || existsSync(join(DIST, "pl", bad))) fail(`forbidden path in dist: ${bad}`);
}
if (existsSync(join(DIST, "admin"))) {
  const extra = readdirSync(join(DIST, "admin")).filter((n) => n !== "index.html" && n !== "assets");
  if (extra.length) fail(`unexpected files in dist/admin: ${extra.join(", ")}`);
  if (!/name="robots" content="noindex/.test(readFileSync(join(DIST, "admin", "index.html"), "utf8"))) fail("dist/admin/index.html must be noindex");
}
const gate = existsSync(page("")) ? readFileSync(page(""), "utf8") : "";
if (!/rel="canonical" href="[^"]+\/en\/"/.test(gate)) fail("language gate at / should canonicalize to /en/");
function walk(d, out = []) { for (const n of readdirSync(d)) { const p = join(d, n); statSync(p).isDirectory() ? walk(p, out) : out.push(p); } return out; }
for (const f of walk(DIST).filter((x) => /\.(html|js|css)$/.test(x))) {
  const t = readFileSync(f, "utf8");
  if (/[\u2013\u2014]/.test(t) && !f.includes("/assets/")) fail(`dash character in ${f}`);
}
if (errors.length) { console.error(errors.map((e) => "FAIL " + e).join("\n")); process.exit(1); }
console.log("check-dist: ok");
