// Runs axe-core (WCAG 2.1 A/AA) on every prerendered route in both locales against a local static server.
// Usage: node scripts/a11y.mjs [baseUrl]  (default http://localhost:4173, serve dist first)
import { createRequire } from "node:module";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const axeSrc = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const base = process.argv[2] || "http://localhost:4173";
function walk(d, o = []) { for (const n of readdirSync(d)) { const p = join(d, n); statSync(p).isDirectory() ? walk(p, o) : n === "index.html" && o.push(p); } return o; }
const routes = walk("dist").map((f) => "/" + relative("dist", f).split(sep).slice(0, -1).join("/")).map((r) => (r === "/" ? r : r + "/"))
  .filter((r) => /^\/(en|pl)\//.test(r) || r === "/");
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
let bad = 0;
for (const r of routes) {
  const p = await ctx.newPage();
  await p.goto(base + r, { waitUntil: "networkidle" });
  await p.waitForTimeout(500);
  await p.evaluate((s) => { document.querySelectorAll(".reveal,[data-reveal]").forEach((e) => e.classList.add("in")); (0, eval)(s); }, axeSrc);
  const res = await p.evaluate(() => window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] }));
  for (const v of res.violations) { bad++; console.log(`${r} [${v.impact}] ${v.id}: ${v.nodes.length} node(s) e.g. ${v.nodes[0].target.join(" ")}`); }
  await p.close();
}
await b.close();
console.log(`a11y: ${routes.length} routes, ${bad} violation group(s)`);
process.exit(bad ? 1 : 0);
