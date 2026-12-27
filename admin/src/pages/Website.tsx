import { ExternalLink, History, Image as ImageIcon, RotateCcw, Search, Type, Undo2, UploadCloud, Database, AlertTriangle } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { IMAGE_SLOTS, type ImageSlot } from "../../../src/content/images";
import { defaultData, defaultI18n, type DataKey } from "../../../src/content/runtime";
import { api, ApiError } from "../api";
import { ImageField } from "../media";
import { AutoText, Badge, Button, Modal, Notice, Spinner, fmtDate, fmtRelative, useConfirm, useToast } from "../ui";
import { SchemaField } from "../website/SchemaForm";
import { DATA_SCHEMA, SITE_PAGES, type SitePage, type TextSource } from "../website/registry";

type Content = { i18n?: Record<string, Record<string, Record<string, string>>>; data?: Partial<Record<DataKey, unknown>>; images?: Record<string, string> };
type Loaded = { contentVersion: number; content: Content; publishedAt: string | null; publishedBy: string | null };

const LOCS = ["en", "pl"] as const;
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v ?? null)) as T;
const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/** Built-in text as flat dot keys: { en: { home: { "hero.title": "..." } } }. */
const FLAT = (() => {
  const out: Record<string, Record<string, Record<string, string>>> = {};
  const res = defaultI18n() as Record<string, Record<string, unknown>>;
  for (const loc of LOCS) {
    out[loc] = {};
    for (const [ns, tree] of Object.entries(res[loc] ?? {})) {
      const flat: Record<string, string> = {};
      const walk = (o: unknown, p: string) => {
        if (typeof o === "string") flat[p] = o;
        else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) walk(v, p ? `${p}.${k}` : k);
      };
      walk(tree, "");
      out[loc][ns] = flat;
    }
  }
  return out;
})();

const keysFor = (src: TextSource) => Object.keys(FLAT.en[src.ns] ?? {}).filter((k) => {
  if (src.prefixes && !src.prefixes.some((p) => k === p || k.startsWith(`${p}.`) || k.startsWith(`${p}_`))) return false;
  if (src.exclude?.some((p) => k === p || k.startsWith(`${p}.`))) return false;
  return true;
});

const humanize = (k: string) => k.split(".").map((s) => s.replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^\w/, (c) => c.toUpperCase())).join(" / ");
const placeholders = (s: string) => (s.match(/\{\{\s*[\w.]+\s*\}\}/g) ?? []).map((x) => x.replace(/\s/g, "")).sort().join(",");

/** Removes empty branches so the stored content holds only real overrides. */
function prune(c: Content): Content {
  const out: Content = {};
  if (c.i18n) {
    for (const loc of Object.keys(c.i18n)) for (const ns of Object.keys(c.i18n[loc] ?? {})) {
      const keys = c.i18n[loc][ns];
      if (keys && Object.keys(keys).length) { out.i18n ??= {}; out.i18n[loc] ??= {}; out.i18n[loc][ns] = keys; }
    }
  }
  if (c.data && Object.keys(c.data).length) out.data = c.data;
  if (c.images && Object.keys(c.images).length) out.images = c.images;
  return out;
}

function pageChanges(p: SitePage, draft: Content, pub: Content) {
  let n = 0;
  for (const src of p.text) for (const k of keysFor(src)) for (const loc of LOCS) if (draft.i18n?.[loc]?.[src.ns]?.[k] !== pub.i18n?.[loc]?.[src.ns]?.[k]) n++;
  for (const d of p.data) if (!same(draft.data?.[d], pub.data?.[d])) n++;
  for (const s of p.images) if (draft.images?.[s] !== pub.images?.[s]) n++;
  return n;
}
function pageOverrides(p: SitePage, c: Content) {
  let n = 0;
  for (const src of p.text) for (const k of keysFor(src)) for (const loc of LOCS) if (c.i18n?.[loc]?.[src.ns]?.[k] !== undefined) n++;
  for (const d of p.data) if (c.data?.[d] !== undefined) n++;
  for (const s of p.images) if (c.images?.[s] !== undefined) n++;
  return n;
}

export function Website() {
  const { page: pageId } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const confirm = useConfirm();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [draft, setDraft] = useState<Content>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const r = await api<Loaded>("content");
      setLoaded(r);
      setDraft(clone(r.content));
    } catch { setError("The website content could not be loaded."); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const page = SITE_PAGES.find((p) => p.id === pageId) ?? SITE_PAGES[0];
  const published = loaded?.content ?? {};
  const dirty = loaded ? !same(prune(draft), prune(published)) : false;
  const changedPages = useMemo(() => SITE_PAGES.filter((p) => loaded && pageChanges(p, draft, published) > 0), [draft, published, loaded]);

  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const publish = async () => {
    if (!loaded) return;
    setBusy(true);
    try {
      const content = prune(draft);
      const summary = changedPages.length ? `Edited ${changedPages.map((p) => p.label).join(", ")}` : "Published";
      const r = await api<{ contentVersion: number; publishedAt: string }>("content", { method: "POST", json: { content, baseContentVersion: loaded.contentVersion, summary } });
      setLoaded({ contentVersion: r.contentVersion, content: clone(content), publishedAt: r.publishedAt, publishedBy: null });
      setDraft(clone(content));
      toast("ok", "Published. The changes are live on the website.");
    } catch (e) {
      if (e instanceof ApiError && e.code === "conflict") toast("bad", "Someone published in the meantime. Reload to see their changes, then make yours again.");
      else toast("bad", e instanceof ApiError && e.code === "invalidContent" ? `Not published: ${String(e.detail)}` : "Not published. Please try again.");
    } finally { setBusy(false); }
  };

  const discard = async () => {
    if (await confirm({ title: "Discard all unpublished changes?", body: `Changes on ${changedPages.map((p) => p.label).join(", ") || "this page"} will be lost.`, confirm: "Discard changes", danger: true })) setDraft(clone(published));
  };

  // Draft setters. A value equal to the built-in default is stored as "no override".
  const setText = (ns: string, key: string, loc: "en" | "pl", v: string) => setDraft((d) => {
    const n = clone(d);
    n.i18n ??= {}; n.i18n[loc] ??= {}; n.i18n[loc][ns] ??= {};
    if (v === (FLAT[loc]?.[ns]?.[key] ?? "")) delete n.i18n[loc][ns][key]; else n.i18n[loc][ns][key] = v;
    return n;
  });
  const setData = (k: DataKey, v: unknown) => setDraft((d) => {
    const n = clone(d);
    n.data ??= {};
    if (same(v, defaultData(k))) delete n.data[k]; else n.data[k] = v;
    return n;
  });
  const setImage = (slot: ImageSlot, v: string) => setDraft((d) => {
    const n = clone(d);
    n.images ??= {};
    if (v === IMAGE_SLOTS[slot].default || (!v && !IMAGE_SLOTS[slot].default)) delete n.images[slot]; else n.images[slot] = v;
    return n;
  });

  if (error) return <div className="p-8"><Notice tone="bad">{error} <button className="font-semibold underline" onClick={() => void load()}>Try again</button></Notice></div>;
  if (!loaded) return <Spinner />;

  const groups = ["Pages", "About", "Membership", "Site-wide"] as const;
  return (
    <div className="flex min-h-full flex-col">
      {/* Publish bar */}
      <div className={`sticky top-0 z-20 border-b px-6 py-3 backdrop-blur transition-colors lg:px-8 ${dirty ? "border-warn/25 bg-warn-soft/95" : "border-line-soft bg-white/90"}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3 text-sm">
            {dirty ? (
              <><span className="grid h-7 w-7 place-items-center rounded-full bg-warn/15 text-warn"><AlertTriangle size={15} /></span>
                <span className="font-semibold text-ink">Unpublished changes</span>
                <span className="truncate text-slate">on {changedPages.map((p) => p.label).join(", ") || "the website"}</span></>
            ) : (
              <><span className="grid h-7 w-7 place-items-center rounded-full bg-ok-soft text-ok"><UploadCloud size={15} /></span>
                <span className="text-slate">{loaded.publishedAt ? <>Everything is published. Last publish {fmtRelative(loaded.publishedAt)}{loaded.publishedBy ? ` by ${loaded.publishedBy}` : ""}.</> : "The website shows its built-in content. Your first publish goes live at once."}</span></>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="ghost" icon={<History size={15} />} onClick={() => setHistoryOpen(true)}>History</Button>
            {dirty && <Button size="sm" icon={<Undo2 size={15} />} onClick={() => void discard()}>Discard</Button>}
            <Button variant="primary" busy={busy} disabled={!dirty} icon={<UploadCloud size={16} />} onClick={() => void publish()}>Save and publish</Button>
          </div>
        </div>
      </div>

      <div className="grid flex-1 lg:grid-cols-[17rem_1fr]">
        {/* Page list */}
        {/* Small screens: a page picker instead of the long list */}
        <div className="border-b border-line-soft bg-white px-4 py-3 lg:hidden">
          <label htmlFor="page-picker" className="mb-1.5 block text-xs font-bold uppercase tracking-[0.08em] text-mute">Page</label>
          <select id="page-picker" className="input" value={page.id} onChange={(e) => nav(`/website/${e.target.value}`)}>
            {groups.map((g) => (
              <optgroup key={g} label={g}>
                {SITE_PAGES.filter((p) => p.group === g).map((p) => {
                  const changes = pageChanges(p, draft, published);
                  return <option key={p.id} value={p.id}>{p.label}{changes > 0 ? " (unpublished changes)" : ""}</option>;
                })}
              </optgroup>
            ))}
          </select>
        </div>
        <nav aria-label="Website pages" className="hidden border-r border-line-soft bg-white px-3 py-5 lg:block">
          {groups.map((g) => (
            <div key={g} className="mb-5">
              <p className="px-3 pb-1.5 text-[0.6875rem] font-bold uppercase tracking-[0.08em] text-mute">{g}</p>
              <ul>
                {SITE_PAGES.filter((p) => p.group === g).map((p) => {
                  const active = p.id === page.id;
                  const changes = pageChanges(p, draft, published);
                  const edited = pageOverrides(p, draft);
                  return (
                    <li key={p.id}>
                      <Link to={`/website/${p.id}`} className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm no-underline transition-colors ${active ? "bg-navy text-white" : "text-ink hover:bg-warm"}`} aria-current={active ? "page" : undefined}>
                        <span className="truncate font-medium">{p.label}</span>
                        {changes > 0 ? <span className={`h-2 w-2 flex-none rounded-full ${active ? "bg-[#ffd27a]" : "bg-warn"}`} title="Unpublished changes" />
                          : edited > 0 ? <span className={`text-[0.6875rem] font-semibold ${active ? "text-white/70" : "text-mute"}`}>{edited} edited</span> : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <PageEditor key={page.id} page={page} draft={draft} published={published} setText={setText} setData={setData} setImage={setImage} />
      </div>

      <HistoryModal open={historyOpen} onOpenChange={setHistoryOpen} dirty={dirty} onRestored={(r) => { setLoaded(r); setDraft(clone(r.content)); nav(`/website/${page.id}`); }} current={loaded.contentVersion} />
    </div>
  );
}

function PageEditor({ page, draft, published, setText, setData, setImage }: {
  page: SitePage; draft: Content; published: Content;
  setText: (ns: string, key: string, loc: "en" | "pl", v: string) => void; setData: (k: DataKey, v: unknown) => void; setImage: (s: ImageSlot, v: string) => void;
}) {
  // Other admin pages can open a given tab and search, for example the form builder's Payment step.
  const [params] = useSearchParams();
  const wanted = params.get("tab");
  const [q, setQ] = useState(params.get("find") ?? "");
  const [tab, setTab] = useState<"text" | "images" | "content">(
    wanted === "text" || (wanted === "images" && page.images.length) || (wanted === "content" && page.data.length) ? (wanted as "text" | "images" | "content") : page.data.length ? "content" : "text");
  const rows = useMemo(() => page.text.flatMap((src) => keysFor(src).map((k) => ({ ns: src.ns, key: k }))), [page]);
  const needle = q.trim().toLowerCase();
  const visible = rows.filter(({ ns, key }) => !needle || key.toLowerCase().includes(needle) || LOCS.some((l) => String(draft.i18n?.[l]?.[ns]?.[key] ?? FLAT[l]?.[ns]?.[key] ?? "").toLowerCase().includes(needle)));

  // Group rows by their first key segment (after "seo." for search-engine text).
  const grouped = useMemo(() => {
    const m = new Map<string, typeof visible>();
    for (const r of visible) {
      const parts = r.key.split(".");
      const g = r.ns === "seo" ? "Search engines and sharing" : r.ns === "common" ? humanize(parts[0]) : humanize(parts[0]);
      if (!m.has(g)) m.set(g, []);
      m.get(g)!.push(r);
    }
    return [...m.entries()];
  }, [visible]);

  const tabs = [
    ...(page.data.length ? [{ id: "content" as const, label: "Content", icon: <Database size={15} />, n: page.data.length }] : []),
    { id: "text" as const, label: "Text", icon: <Type size={15} />, n: rows.length },
    ...(page.images.length ? [{ id: "images" as const, label: "Images", icon: <ImageIcon size={15} />, n: page.images.length }] : []),
  ];

  return (
    <div className="min-w-0 px-6 py-7 lg:px-10">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[1.6rem] font-extrabold tracking-[-0.03em]">{page.label}</h1>
          <p className="mt-1 max-w-2xl text-slate">{page.description}</p>
        </div>
        {page.path !== null && (
          <div className="flex gap-2">
            <a href={`/en/${page.path}${page.path ? "/" : ""}`} target="_blank" rel="noopener" className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-white px-3 text-sm font-semibold text-navy no-underline hover:bg-warm">View page <ExternalLink size={14} /></a>
            <a href={`/pl/${page.path}${page.path ? "/" : ""}`} target="_blank" rel="noopener" className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-white px-3 text-sm font-semibold text-navy no-underline hover:bg-warm">Polish <ExternalLink size={14} /></a>
          </div>
        )}
      </div>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-line-soft">
        <div className="scroll-thin -mx-1 flex max-w-full gap-1 overflow-x-auto px-1" role="tablist">
          {tabs.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} type="button" onClick={() => setTab(t.id)}
              className={`-mb-px inline-flex flex-none items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-semibold transition-colors sm:px-3.5 ${tab === t.id ? "border-red text-navy" : "border-transparent text-slate hover:text-navy"}`}>
              {t.icon}{t.label}<span className="rounded-full bg-warm px-1.5 text-[0.6875rem] text-slate">{t.n}</span>
            </button>
          ))}
        </div>
        {tab === "text" && (
          <label className="relative mb-2 w-full sm:w-72">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
            <input className="input !h-9 !py-1.5 !pl-9 text-sm" placeholder="Find text on this page" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Find text on this page" />
          </label>
        )}
      </div>

      {tab === "content" && (
        <div className="grid gap-6">
          {page.data.map((k) => {
            const s = DATA_SCHEMA[k];
            const value = draft.data?.[k] !== undefined ? draft.data[k] : defaultData(k);
            const edited = draft.data?.[k] !== undefined;
            const unpub = !same(draft.data?.[k], published.data?.[k]);
            return (
              <section key={k} className="card p-6">
                <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2"><h2 className="text-lg">{s.label}</h2>{unpub ? <Badge tone="warn" dot>Unpublished</Badge> : edited ? <Badge tone="info">Edited</Badge> : null}</div>
                    {s.hint && <p className="mt-1 max-w-2xl text-sm text-slate">{s.hint}</p>}
                  </div>
                  {edited && <Button size="sm" variant="ghost" icon={<RotateCcw size={14} />} onClick={() => setData(k, defaultData(k))}>Reset to original</Button>}
                </div>
                <SchemaField f={s.field} value={value} onChange={(v) => setData(k, v)} />
              </section>
            );
          })}
        </div>
      )}

      {tab === "images" && (
        <div className="grid gap-4 md:grid-cols-2">
          {page.images.map((slot) => {
            const def = IMAGE_SLOTS[slot].default;
            const v = draft.images?.[slot] ?? def;
            const unpub = draft.images?.[slot] !== published.images?.[slot];
            return (
              <div key={slot} className={`card p-5 ${unpub ? "ring-2 ring-warn/30" : ""}`}>
                <ImageField label={IMAGE_SLOTS[slot].label} value={v} defaultValue={def} onChange={(k) => setImage(slot, k)} />
              </div>
            );
          })}
        </div>
      )}

      {tab === "text" && (
        <div className="grid gap-8">
          {grouped.length === 0 && <p className="py-10 text-center text-slate">No text matches "{q}".</p>}
          {grouped.map(([g, list]) => (
            <section key={g} className="card overflow-hidden">
              <h2 className="border-b border-line-soft bg-warm/50 px-5 py-3 text-[0.9375rem]">{g}</h2>
              <ul className="divide-y divide-line-soft">
                {list.map(({ ns, key }) => <TextRow key={`${ns}:${key}`} ns={ns} k={key} draft={draft} published={published} setText={setText} />)}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function TextRow({ ns, k, draft, published, setText }: { ns: string; k: string; draft: Content; published: Content; setText: (ns: string, key: string, loc: "en" | "pl", v: string) => void }) {
  const def = { en: FLAT.en[ns]?.[k] ?? "", pl: FLAT.pl?.[ns]?.[k] ?? "" };
  const val = { en: draft.i18n?.en?.[ns]?.[k] ?? def.en, pl: draft.i18n?.pl?.[ns]?.[k] ?? def.pl };
  const edited = LOCS.some((l) => draft.i18n?.[l]?.[ns]?.[k] !== undefined);
  const unpub = LOCS.some((l) => draft.i18n?.[l]?.[ns]?.[k] !== published.i18n?.[l]?.[ns]?.[k]);
  const long = Math.max(def.en.length, def.pl.length, val.en.length) > 44;
  const ph = placeholders(def.en);
  const broken = ph && LOCS.some((l) => val[l] && placeholders(val[l]) !== ph);
  const label = humanize(ns === "seo" ? k.split(".").slice(2).join(".") || k : k.split(".").slice(1).join(".") || k);
  const box = (l: "en" | "pl") => (
    <div className="relative min-w-0">
      <span className="pointer-events-none absolute left-2.5 top-2.5 z-[1] rounded bg-warm px-1.5 text-[0.6875rem] font-bold tracking-wide text-slate">{l.toUpperCase()}</span>
      {long ? <AutoText value={val[l]} onChange={(v) => setText(ns, k, l, v)} className="!pl-12 text-sm" lang={l} aria-label={`${label}, ${l === "en" ? "English" : "Polish"}`} />
        : <input className="input !pl-12 text-sm" value={val[l]} onChange={(e) => setText(ns, k, l, e.target.value)} lang={l} aria-label={`${label}, ${l === "en" ? "English" : "Polish"}`} />}
    </div>
  );
  return (
    <li className={`px-5 py-4 ${unpub ? "bg-warn-soft/40" : ""}`}>
      <div className="mb-2 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <p className="truncate text-[0.8125rem] font-semibold text-navy">{label}</p>
          {unpub ? <Badge tone="warn" dot>Unpublished</Badge> : edited ? <Badge tone="info">Edited</Badge> : null}
        </div>
        {edited && <button type="button" onClick={() => { setText(ns, k, "en", def.en); setText(ns, k, "pl", def.pl); }} className="inline-flex flex-none items-center gap-1 text-xs font-semibold text-slate hover:text-navy"><RotateCcw size={12} />Original</button>}
      </div>
      <div className="grid gap-2 lg:grid-cols-2">{box("en")}{box("pl")}</div>
      {broken && <p className="mt-2 text-xs font-medium text-warn">Keep {ph.split(",").join(" and ")} in the text: the website fills it in.</p>}
    </li>
  );
}

function HistoryModal({ open, onOpenChange, dirty, onRestored, current }: { open: boolean; onOpenChange: (o: boolean) => void; dirty: boolean; onRestored: (r: Loaded) => void; current: number }) {
  const [list, setList] = useState<{ version: number; summary: string; published_at: string; published_by: string }[] | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const toast = useToast();
  const confirm = useConfirm();
  useEffect(() => { if (open) void api<{ versions: typeof list }>("content/history").then((r) => setList(r.versions)).catch(() => setList([])); }, [open]);
  const restore = async (v: number) => {
    if (!(await confirm({ title: v ? `Restore version ${v}?` : "Restore the original website content?", body: <>This publishes {v ? `version ${v}` : "the built-in content"} as a new version, live at once.{dirty ? " Your unpublished changes will be lost." : ""} Nothing is deleted: you can restore the current version again from this list.</>, confirm: "Restore and publish" }))) return;
    setBusy(v);
    try {
      const r = await api<{ contentVersion: number; content: Content }>("content/restore", { method: "POST", json: { version: v } });
      onRestored({ contentVersion: r.contentVersion, content: r.content, publishedAt: new Date().toISOString(), publishedBy: null });
      toast("ok", "Restored and published.");
      onOpenChange(false);
    } catch { toast("bad", "Could not restore. Please try again."); }
    finally { setBusy(null); }
  };
  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Version history" description="Every publish is kept. Restoring publishes that version again.">
      {list === null ? <Spinner /> : (
        <ul className="grid gap-2">
          {list.map((v) => (
            <li key={v.version} className="flex items-center justify-between gap-4 rounded-xl border border-line-soft px-4 py-3">
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-sm font-semibold text-ink">Version {v.version}{v.version === current && <Badge tone="ok">Live</Badge>}</p>
                <p className="truncate text-xs text-slate">{v.summary || "Published"} · {fmtDate(v.published_at, true)}{v.published_by ? ` · ${v.published_by}` : ""}</p>
              </div>
              {v.version !== current && <Button size="sm" busy={busy === v.version} onClick={() => void restore(v.version)}>Restore</Button>}
            </li>
          ))}
          <li className="flex items-center justify-between gap-4 rounded-xl border border-dashed border-line px-4 py-3">
            <div><p className="text-sm font-semibold text-ink">Original content</p><p className="text-xs text-slate">The website as it was built, before any edits</p></div>
            {current !== 0 && <Button size="sm" busy={busy === 0} onClick={() => void restore(0)}>Restore</Button>}
          </li>
        </ul>
      )}
    </Modal>
  );
}
