// Turns the legacy source images (assets-src/, fetched from the old pccp.ph by scripts/legacy-assets.json) into
// responsive WebP files under public/assets/img and writes src/content/image-manifest.json with real dimensions.
// Run: npm run images
import { renameSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, rmSync } from "node:fs";
import { dirname, extname, join, relative } from "node:path";
import sharp from "sharp";

const SRC = "assets-src";
const OUT = "public/assets/img";
const WIDTHS = [480, 960, 1600];
const sources = JSON.parse(readFileSync("scripts/legacy-assets.json", "utf8"));

// Fetch anything missing so a fresh checkout can rebuild its images.
for (const s of sources) {
  if (existsSync(s.file)) continue;
  mkdirSync(dirname(s.file), { recursive: true });
  const res = await fetch(s.url);
  if (!res.ok) throw new Error(`fetch failed ${res.status} ${s.url}`);
  writeFileSync(s.file, Buffer.from(await res.arrayBuffer()));
}

rmSync(OUT, { recursive: true, force: true });
const manifest = {};

async function emit(key, pipeline, widths, meta) {
  const outDir = join(OUT, dirname(key));
  mkdirSync(outDir, { recursive: true });
  const made = [];
  for (const w of widths) {
    if (w > meta.width && made.length) continue;
    const target = Math.min(w, meta.width);
    const file = `${key}-${target}.webp`;
    const info = await pipeline().resize({ width: target, withoutEnlargement: true }).webp({ quality: 74, effort: 5 }).toFile(join(OUT, file));
    // Name the file after the width actually produced, so the manifest and the files on disk always agree.
    if (info.width !== target) renameSync(join(OUT, file), join(OUT, `${key}-${info.width}.webp`));
    made.push({ w: info.width, h: info.height });
  }
  const last = made[made.length - 1];
  manifest[key] = { widths: made.map((m) => m.w), ratio: Number((last.w / last.h).toFixed(4)), w: last.w, h: last.h };
}

for (const s of sources) {
  if (s.file.startsWith("assets-src/brand/")) continue;
  const key = relative(SRC, s.file).replace(extname(s.file), "").replaceAll("\\", "/");
  const img = sharp(s.file, { failOn: "none" }).rotate();
  const meta = await img.metadata();
  if (s.file.startsWith("assets-src/people/")) {
    // Preferred: the unified 4:5 portrait (same light ground and framing for every leader), made by scripts/unify-portraits.py.
    const unified = s.file.replace("assets-src/people/", "assets-src/people-unified/").replace(/\.(jpg|jpeg|png)$/, ".png");
    if (existsSync(unified)) {
      await emit(key, () => sharp(unified), [400, 800], { width: 800 });
      continue;
    }
    // Square portrait crops, kept as supplied (no retouching).
    const side = Math.min(meta.width, meta.height);
    const inset = s.file.endsWith("maciej-mikurda.png") ? Math.round(side * 0.02) : 0;
    const crop = () => sharp(s.file, { failOn: "none" }).rotate().extract({ left: Math.floor((meta.width - side) / 2) + inset, top: inset, width: side - inset * 2, height: side - inset * 2 }).resize({ width: 640 });
    await emit(key, crop, [320, 640], { width: 640 });
    continue;
  }
  await emit(key, () => sharp(s.file, { failOn: "none" }).rotate(), WIDTHS, { width: meta.width });
}

// Client photographs supplied directly (not from the legacy site): every file in assets-src/gallery/.
for (const f of existsSync(`${SRC}/gallery`) ? readdirSync(`${SRC}/gallery`) : []) {
  const file = `${SRC}/gallery/${f}`;
  const meta = await sharp(file).metadata();
  await emit(`gallery/${f.replace(extname(f), "")}`, () => sharp(file), WIDTHS, { width: meta.width });
}

// Logo: the supplied file, only resized. Never redrawn.
mkdirSync("public/brand", { recursive: true });
const logoMeta = await sharp("assets-src/brand/logo.jpg").metadata();
for (const w of [320, 640]) await sharp("assets-src/brand/logo.jpg").resize({ width: w }).webp({ quality: 96 }).toFile(`public/brand/pccp-logo-${w}.webp`);
await sharp("assets-src/brand/logo.jpg").png().toFile("public/brand/pccp-logo.png");
manifest["brand/logo"] = { widths: [320, 640], ratio: Number((logoMeta.width / logoMeta.height).toFixed(4)), w: logoMeta.width, h: logoMeta.height };

// Favicon set: the first letter of the supplied logo, cropped (not redrawn), centred on white.
{
  const { data, info } = await sharp("assets-src/brand/logo.jpg").raw().toBuffer({ resolveWithObject: true });
  let end = 0, started = false;
  for (let x = 0; x < info.width; x++) {
    let red = false;
    for (let y = 0; y < info.height; y += 3) { const i = (y * info.width + x) * 3; if (data[i] > 150 && data[i + 1] < 90) { red = true; break; } }
    if (red) started = true;
    else if (started && x > 40) { end = x; break; }
  }
  const letter = await sharp("assets-src/brand/logo.jpg").extract({ left: 0, top: 0, width: end, height: info.height }).toBuffer();
  const sq = Math.max(end, info.height) + 40;
  const base = await sharp({ create: { width: sq, height: sq, channels: 3, background: "#ffffff" } }).composite([{ input: letter, gravity: "centre" }]).png().toBuffer();
  const sizes = { "favicon-32.png": 32, "apple-touch-icon.png": 180, "icon-192.png": 192, "icon-512.png": 512 };
  for (const [f, s] of Object.entries(sizes)) await sharp(base).resize(s, s).png().toFile(`public/${f}`);
  // favicon.ico that wraps a 32px PNG (valid ICO container).
  const png32 = await sharp(base).resize(32, 32).png().toBuffer();
  const head = Buffer.alloc(22);
  head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(1, 4);
  head[6] = 32; head[7] = 32; head.writeUInt16LE(1, 10); head.writeUInt16LE(32, 12); head.writeUInt32LE(png32.length, 14); head.writeUInt32LE(22, 18);
  writeFileSync("public/favicon.ico", Buffer.concat([head, png32]));
}

writeFileSync("src/content/image-manifest.json", JSON.stringify(manifest, null, 1));
console.log(`images ok: ${Object.keys(manifest).length} entries`);
