// Uploads dist/ to the KV namespace "pccp-website-site" via the Cloudflare API and deploys the preview Worker.
// Env: CLOUDFLARE_ACCOUNT_ID. The API credential is injected by the network proxy (no token is stored here).
import { readFileSync, readdirSync, statSync, writeFileSync, rmSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { execSync } from "node:child_process";
const A = process.env.CLOUDFLARE_ACCOUNT_ID;
if (!A) throw new Error("CLOUDFLARE_ACCOUNT_ID is required");
const api = (p, init = {}) => fetch(`https://api.cloudflare.com/client/v4/accounts/${A}${p}`, init).then((r) => r.json());
const NS = "pccp-website-site";
let list = await api("/storage/kv/namespaces?per_page=100");
let ns = list.result.find((n) => n.title === NS);
if (!ns) { const c = await api("/storage/kv/namespaces", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ title: NS }) }); ns = c.result; }
const files = [];
(function walk(d) { for (const n of readdirSync(d)) { const p = join(d, n); statSync(p).isDirectory() ? walk(p) : files.push(p); } })("dist");
let batch = [], size = 0, count = 0;
const flush = async () => {
  if (!batch.length) return;
  const r = await api(`/storage/kv/namespaces/${ns.id}/bulk`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(batch) });
  if (!r.success) throw new Error("bulk failed " + JSON.stringify(r.errors));
  count += batch.length; batch = []; size = 0;
};
for (const f of files) {
  const buf = readFileSync(f);
  const key = "/" + relative("dist", f).split(sep).join("/");
  batch.push({ key, value: buf.toString("base64"), base64: true });
  size += buf.length * 1.4;
  if (size > 12e6 || batch.length >= 200) await flush();
}
await flush();
console.log(`kv: ${count} files uploaded to ${ns.id}`);
const cfg = readFileSync("wrangler.preview.jsonc", "utf8").replace("__KV_ID__", ns.id);
writeFileSync(".wrangler-preview.jsonc", cfg);
try { console.log(execSync("npx wrangler deploy -c .wrangler-preview.jsonc", { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] })); }
finally { rmSync(".wrangler-preview.jsonc", { force: true }); }
