// Generates Open Graph images (1200x630): one per locale for the site, one per news article (cover photo + title).
// Uses the pre-installed Chromium via Playwright to render HTML to PNG/JPEG. Run after `npm run images`.
import { createRequire } from "node:module";
import { readFileSync, mkdirSync, existsSync } from "node:fs";
import { resolve, join } from "node:path";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const root = resolve(".");
const MIME = { png: "image/png", webp: "image/webp", jpg: "image/jpeg", woff2: "font/woff2" };
// about:blank pages cannot read file:// URLs, so every asset is inlined as a data URI.
const url = (p) => `data:${MIME[p.split(".").pop()]};base64,${readFileSync(join(root, p)).toString("base64")}`;
const src = readFileSync("src/content/news.ts", "utf8");
const body = src.slice(src.indexOf("export const NEWS"));
const NEWS = new Function(`return ${body.slice(body.indexOf("= [") + 2, body.lastIndexOf("];") + 1)}`)();

const font = url("node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2");
const css = `
@font-face{font-family:M;src:url("${font}");font-weight:200 800}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;background:#0B1D30;font-family:M,sans-serif;color:#fff;overflow:hidden;position:relative}
.plate{position:absolute;left:64px;top:56px;background:#fff;border-radius:10px;padding:14px 22px}
.plate img{height:56px;display:block}
.bar{position:absolute;left:0;right:0;bottom:0;height:10px;background:#D61B39}
`;
const logo = url("public/brand/pccp-logo.png");

const siteHtml = (line1, line2, sub) => `<style>${css}
h1{position:absolute;left:64px;top:210px;width:1000px;font-size:76px;line-height:1.05;font-weight:800;letter-spacing:-0.02em}
p{position:absolute;left:64px;bottom:64px;font-size:26px;color:#B99A62;letter-spacing:.14em;text-transform:uppercase;font-weight:600}
</style><div class="plate"><img src="${logo}"></div><h1>${line1}<br>${line2}</h1><p>${sub}</p><div class="bar"></div>`;

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const articleHtml = (title, date, photo) => `<style>${css}
.photo{position:absolute;right:0;top:0;width:520px;height:630px;background:url("${photo}") center/cover}
.photo::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#0B1D30 0%,rgba(11,29,48,0) 45%)}
h1{position:absolute;left:64px;top:170px;width:640px;font-size:${title.length > 90 ? 40 : 48}px;line-height:1.12;font-weight:800;letter-spacing:-0.01em}
p{position:absolute;left:64px;bottom:60px;font-size:22px;color:#B99A62;letter-spacing:.14em;text-transform:uppercase;font-weight:600}
</style><div class="photo"></div><div class="plate"><img src="${logo}"></div><h1>${esc(title)}</h1><p>${date}</p><div class="bar"></div>`;

const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 1200, height: 630 } });
mkdirSync("public/og/news", { recursive: true });
const shot = async (html, path, type) => {
  await page.setContent(html, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150);
  await page.screenshot({ path, type, ...(type === "jpeg" ? { quality: 84 } : {}) });
};
await shot(siteHtml("Connecting Poland and the", "Philippines.", "Polish Chamber of Commerce in the Philippines"), "public/og/og-en.png", "png");
await shot(siteHtml("Łączymy Polskę i", "Filipiny.", "Polska Izba Handlowa na Filipinach"), "public/og/og-pl.png", "png");
let n = 0;
for (const item of NEWS) {
  const key = item.images?.[0]?.key;
  const photo = key && existsSync(`public/assets/img/${key}-960.webp`) ? url(`public/assets/img/${key}-960.webp`) : "";
  const date = new Date(item.date + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  await shot(articleHtml(item.title.en, date, photo), `public/og/news/${item.slug}.jpg`, "jpeg");
  n++;
}
await b.close();
console.log(`og: 2 site images, ${n} articles`);
