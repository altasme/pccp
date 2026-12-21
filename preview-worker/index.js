// TEMPORARY preview host. Serves the files of dist/ from Workers KV, applying _headers and _redirects.
// Used only because wrangler's Static Assets upload returns 401 inside the build session (the proxy replaces the
// upload-session token). Production uses wrangler.jsonc (Workers Static Assets). Delete this folder and the KV
// namespace after Workers Builds is connected.
import { handleApi, isApi } from "../worker/api.ts";

const TYPES = {
  html: "text/html; charset=utf-8", css: "text/css; charset=utf-8", js: "text/javascript; charset=utf-8",
  json: "application/json; charset=utf-8", xml: "application/xml; charset=utf-8", txt: "text/plain; charset=utf-8",
  svg: "image/svg+xml", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", mp4: "video/mp4", webm: "video/webm", avif: "image/avif",
  ico: "image/x-icon", woff2: "font/woff2", woff: "font/woff", webmanifest: "application/manifest+json",
};
let redirects = null;
let headerRules = null;
let loadedAt = 0;
const RULES_TTL_MS = 30000; // refresh rules so a new upload is picked up without a Worker redeploy

async function loadRules(env) {
  if (Date.now() - loadedAt > RULES_TTL_MS) { redirects = null; headerRules = null; loadedAt = Date.now(); }
  if (!redirects) {
    redirects = new Map();
    const t = (await env.SITE.get("/_redirects")) || "";
    for (const line of t.split("\n")) {
      const [from, to, status] = line.trim().split(/\s+/);
      if (from && to) redirects.set(from, { to, status: Number(status) || 301 });
    }
  }
  if (!headerRules) {
    headerRules = [];
    const t = (await env.SITE.get("/_headers")) || "";
    let cur = null;
    for (const raw of t.split("\n")) {
      if (!raw.trim()) continue;
      if (!raw.startsWith(" ") && !raw.startsWith("\t")) { cur = { pattern: raw.trim(), headers: [] }; headerRules.push(cur); }
      else if (cur) { const i = raw.indexOf(":"); cur.headers.push([raw.slice(0, i).trim(), raw.slice(i + 1).trim()]); }
    }
  }
}
const matches = (pattern, path) => (pattern.endsWith("*") ? path.startsWith(pattern.slice(0, -1)) : path === pattern);

async function getFile(env, key) {
  const r = await env.SITE.get(key, { type: "arrayBuffer" });
  return r;
}

export default {
  async fetch(request, env) {
    await loadRules(env);
    const url = new URL(request.url);
    if (isApi(url)) return handleApi(request, env);
    let path = decodeURIComponent(url.pathname);
    const hit = redirects.get(url.pathname) || redirects.get(path);
    if (hit) {
      return new Response(null, { status: hit.status, headers: { Location: hit.to } });
    }
    let key = path;
    let body = null;
    let status = 200;
    if (path.endsWith("/")) key = path + "index.html";
    body = await getFile(env, key);
    if (!body && !/\.[a-z0-9]+$/i.test(path)) {
      const dir = await getFile(env, path + "/index.html");
      if (dir) { url.pathname = path + "/"; return Response.redirect(url.toString(), 301); }
    }
    if (!body) {
      status = 404;
      const loc = path.startsWith("/pl/") ? "/pl/404.html" : path.startsWith("/en/") ? "/en/404.html" : "/404.html";
      key = loc;
      body = await getFile(env, loc);
    }
    if (!body) return new Response("Not found", { status: 404 });
    const ext = key.split(".").pop().toLowerCase();
    const headers = new Headers({ "Content-Type": TYPES[ext] || "application/octet-stream" });
    for (const rule of headerRules) if (matches(rule.pattern, url.pathname)) for (const [k, v] of rule.headers) headers.set(k, v);
    return new Response(request.method === "HEAD" ? null : body, { status, headers });
  },
};
