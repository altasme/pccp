import { CalendarDays, ChevronDown, Eye, EyeOff, ImagePlus, Images, MapPin, MoreHorizontal, Pencil, RotateCcw, Search, Star, Trash2, X, Newspaper, ExternalLink } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { NEWS } from "../../../src/content/news";
import type { Block, NewsItem } from "../../../src/content/types";
import { api, ApiError } from "../api";
import { addToLibrary, ImagePicker, thumb, uploadImage, useMediaLibrary } from "../media";
import { AutoText, Badge, Button, Empty, Modal, Notice, PageHeader, Spinner, fmtDate, useConfirm, useToast } from "../ui";

type Row = { slug: string; kind: "post" | "edit" | "hide"; status: "published" | "hidden"; data: NewsItem | null; created_at: string; updated_at: string; created_by: string | null; updated_by: string | null };
type FeedItem = { slug: string; item: NewsItem; source: "post" | "built-in"; state: "live" | "hidden" | "edited" | "removed"; row?: Row };

const CATEGORIES: [string, string][] = [["news", "News"], ["announcements", "Announcement"], ["events", "Event"], ["business", "Business"], ["trade_investment", "Trade and investment"], ["delegations", "Delegation"], ["institutional", "Institutional"]];
const CAT = Object.fromEntries(CATEGORIES);
const ACTIVITIES: [string, string][] = [["", "Not an event"], ["networking", "Networking"], ["conference", "Conference"], ["business_forum", "Business forum"], ["delegation", "Delegation"], ["other", "Other activity"]];
const TOPICS: [string, string][] = [["poland-philippines-cooperation", "Poland-Philippines cooperation"], ["doing-business-in-the-philippines", "Doing business in the Philippines"], ["doing-business-in-poland", "Doing business in Poland"], ["investment-opportunities", "Investment opportunities"], ["networking-partnerships", "Networking and partnerships"]];
const BUILT_IN_SLUGS = NEWS.map((n) => n.slug);

/** Plain text to article blocks: blank lines split paragraphs; lines starting with "- " make a bullet list. */
export function textToBlocks(text: string): Block[] {
  const out: Block[] = [];
  for (const chunk of text.replace(/\r/g, "").split(/\n\s*\n/)) {
    const lines = chunk.split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    if (lines.every((l) => /^[-*\u2022]\s+/.test(l))) out.push({ type: "ul", items: lines.map((l) => l.replace(/^[-*\u2022]\s+/, "")) });
    else out.push({ type: "p", text: lines.join(" ") });
  }
  return out;
}
export const blocksToText = (b: Block[] | null | undefined) => (b ?? []).map((x) => (x.type === "p" ? x.text : x.items.map((i) => `- ${i}`).join("\n"))).join("\n\n");

type Photo = { key?: string; file?: File; preview: string; alt: string };
type Draft = {
  title: string; text: string; photos: Photo[]; category: string; date: string;
  excerpt: string; location: string; activity: string; eventStart: string; eventEnd: string; topics: string[];
  titlePl: string; textPl: string; excerptPl: string;
};
const today = () => new Date().toISOString().slice(0, 10);
const empty = (): Draft => ({ title: "", text: "", photos: [], category: "news", date: today(), excerpt: "", location: "", activity: "", eventStart: "", eventEnd: "", topics: [], titlePl: "", textPl: "", excerptPl: "" });
function fromItem(n: NewsItem, byId: Record<string, { widths: number[] }>): Draft {
  return {
    title: n.title.en ?? "", text: blocksToText(n.body.en), category: n.category, date: n.date, excerpt: n.excerpt.en ?? "",
    photos: n.images.map((i) => ({ key: i.key, preview: thumb(i.key, 480, byId as never) ?? "", alt: i.alt.en ?? "" })),
    location: n.location ?? "", activity: n.activity ?? "", eventStart: n.eventStart ?? "", eventEnd: n.eventEnd ?? "", topics: [...n.topics],
    titlePl: n.title.pl ?? "", textPl: blocksToText(n.body.pl), excerptPl: n.excerpt.pl ?? "",
  };
}

export function News() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState(false);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "posts" | "hidden">("all");
  const [editing, setEditing] = useState<FeedItem | null>(null);
  const [sp, setSp] = useSearchParams();
  const [composeOpen, setComposeOpen] = useState(sp.get("compose") === "1");
  useEffect(() => { if (sp.get("compose")) setSp({}, { replace: true }); }, [sp, setSp]);
  const toast = useToast();
  const confirm = useConfirm();

  const load = useCallback(async () => {
    setError(false);
    try { setRows((await api<{ items: Row[] }>("news")).items); } catch { setError(true); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const feed = useMemo<FeedItem[]>(() => {
    if (!rows) return [];
    const bySlug = new Map(rows.map((r) => [r.slug, r]));
    const items: FeedItem[] = NEWS.map((n) => {
      const r = bySlug.get(n.slug);
      if (!r) return { slug: n.slug, item: n, source: "built-in", state: "live" };
      if (r.kind === "hide") return { slug: n.slug, item: n, source: "built-in", state: "removed", row: r };
      return { slug: n.slug, item: r.data ?? n, source: "built-in", state: r.status === "hidden" ? "removed" : "edited", row: r };
    });
    for (const r of rows) if (r.kind === "post" && r.data) items.push({ slug: r.slug, item: r.data, source: "post", state: r.status === "hidden" ? "hidden" : "live", row: r });
    return items.sort((a, b) => b.item.date.localeCompare(a.item.date) || (b.row?.created_at ?? "").localeCompare(a.row?.created_at ?? ""));
  }, [rows]);

  const shown = feed.filter((f) => {
    if (filter === "posts" && f.source !== "post") return false;
    if (filter === "hidden" && f.state !== "hidden" && f.state !== "removed") return false;
    const n = q.trim().toLowerCase();
    return !n || `${f.item.title.en} ${f.item.excerpt.en}`.toLowerCase().includes(n);
  });

  const act = async (f: FeedItem, what: "hide" | "show" | "delete" | "revert") => {
    try {
      if (what === "delete") {
        if (!(await confirm({ title: "Delete this post?", body: <>"{f.item.title.en}" is removed from the website for good. To take it down for now, hide it instead.</>, confirm: "Delete post", danger: true }))) return;
        await api(`news/${f.slug}`, { method: "DELETE" });
      } else if (what === "revert") {
        if (!(await confirm({ title: f.state === "removed" ? "Put this article back?" : "Undo your edits to this article?", body: f.state === "removed" ? "The original article returns to the website." : "The article goes back to its original text and photos.", confirm: f.state === "removed" ? "Put back" : "Undo edits" }))) return;
        await api(`news/${f.slug}`, { method: "DELETE" });
      } else {
        await api(`news/${f.slug}/visibility`, { method: "POST", json: { hidden: what === "hide", builtIn: f.source === "built-in" } });
      }
      toast("ok", what === "hide" ? "Hidden from the website" : what === "show" ? "Visible on the website again" : what === "delete" ? "Post deleted" : "Restored");
      void load();
    } catch { toast("bad", "That did not work. Please try again."); }
  };

  return (
    <div className="px-6 py-8 lg:px-10">
      <PageHeader title="News" description="Share news, events and announcements. A post appears on the website's News page, and on Events if it is an event, the moment you post it." />
      <div className="mx-auto grid max-w-3xl gap-6">
        <ComposerTrigger onOpen={() => setComposeOpen(true)} />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-lg bg-white p-1 text-sm font-semibold shadow-sm ring-1 ring-line-soft">
            {([["all", "All articles"], ["posts", "Posted here"], ["hidden", "Hidden"]] as const).map(([k, l]) => (
              <button key={k} type="button" onClick={() => setFilter(k)} className={`rounded-md px-3 py-1.5 ${filter === k ? "bg-navy text-white" : "text-slate hover:text-navy"}`}>{l}</button>
            ))}
          </div>
          <label className="relative w-64 max-w-full">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
            <input className="input !h-9 !py-1.5 !pl-9 text-sm" placeholder="Search articles" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search articles" />
          </label>
        </div>

        {error ? <Notice tone="bad">News could not be loaded. <button className="font-semibold underline" onClick={() => void load()}>Try again</button></Notice>
          : !rows ? <Spinner /> : shown.length === 0 ? <div className="card"><Empty icon={<Newspaper size={22} />} title="Nothing here" body={filter === "hidden" ? "No hidden articles." : "No articles match your search."} /></div>
          : shown.map((f) => <FeedCard key={f.slug} f={f} onEdit={() => setEditing(f)} onAct={(w) => void act(f, w)} />)}
      </div>

      <Composer open={composeOpen} onOpenChange={setComposeOpen} onDone={() => void load()} />
      {editing && <Composer open onOpenChange={(o) => !o && setEditing(null)} editing={editing} onDone={() => { setEditing(null); void load(); }} />}
    </div>
  );
}

function ComposerTrigger({ onOpen }: { onOpen: () => void }) {
  return (
    <div className="card p-4">
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 flex-none place-items-center overflow-hidden rounded-full bg-white ring-1 ring-line"><img src="/brand/pccp-logo-320.webp" alt="" className="w-9" /></span>
        <button type="button" onClick={onOpen} className="h-11 flex-1 rounded-full bg-warm px-5 text-left text-slate transition-colors hover:bg-line-soft">What is new at PCCP?</button>
      </div>
      <div className="mt-3 flex gap-1 border-t border-line-soft pt-3">
        <button type="button" onClick={onOpen} className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold text-slate hover:bg-warm"><Images size={18} className="text-ok" />Photos</button>
        <button type="button" onClick={onOpen} className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold text-slate hover:bg-warm"><CalendarDays size={18} className="text-red" />Event</button>
        <button type="button" onClick={onOpen} className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold text-slate hover:bg-warm"><Newspaper size={18} className="text-info" />Article</button>
      </div>
    </div>
  );
}

function FeedCard({ f, onEdit, onAct }: { f: FeedItem; onEdit: () => void; onAct: (w: "hide" | "show" | "delete" | "revert") => void }) {
  const [menu, setMenu] = useState(false);
  const { byId } = useMediaLibrary();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu) return;
    const away = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setMenu(false); };
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, [menu]);
  const n = f.item;
  const cover = n.images[0] ? thumb(n.images[0].key, 960, byId) : null;
  const live = f.state === "live" || f.state === "edited";
  const state = f.state === "live" ? <Badge tone="ok" dot>Live</Badge> : f.state === "edited" ? <Badge tone="info" dot>Live, edited</Badge> : f.state === "hidden" ? <Badge tone="neutral">Hidden</Badge> : <Badge tone="neutral">Removed</Badge>;
  return (
    <article className={`card overflow-hidden ${live ? "" : "opacity-75"}`}>
      <div className="flex items-start justify-between gap-3 px-5 pt-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid h-10 w-10 flex-none place-items-center overflow-hidden rounded-full bg-white ring-1 ring-line"><img src="/brand/pccp-logo-320.webp" alt="" className="w-8" /></span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-ink">PCCP <span className="font-normal text-slate">· {CAT[n.category] ?? n.category}</span></p>
            <p className="text-xs text-mute">{fmtDate(n.date)}{f.source === "post" && f.row?.created_by ? ` · posted by ${f.row.created_by}` : f.source === "built-in" ? " · from the original website" : ""}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {state}
          <div className="relative" ref={ref}>
            <button type="button" onClick={() => setMenu((m) => !m)} className="grid h-9 w-9 place-items-center rounded-full text-slate hover:bg-warm" aria-label="Actions" aria-expanded={menu}><MoreHorizontal size={18} /></button>
            {menu && (
              <div className="rise absolute right-0 top-10 z-10 w-56 rounded-xl bg-white p-1.5 shadow-xl shadow-navy-deep/15 ring-1 ring-line-soft">
                {live && <a href={`/en/news/${f.slug}/`} target="_blank" rel="noopener" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink no-underline hover:bg-warm"><ExternalLink size={15} />View on website</a>}
                {f.state !== "removed" && <button type="button" onClick={() => { setMenu(false); onEdit(); }} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-ink hover:bg-warm"><Pencil size={15} />Edit</button>}
                {f.source === "post" && <button type="button" onClick={() => { setMenu(false); onAct(f.state === "hidden" ? "show" : "hide"); }} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-ink hover:bg-warm">{f.state === "hidden" ? <><Eye size={15} />Show on website</> : <><EyeOff size={15} />Hide from website</>}</button>}
                {f.source === "built-in" && f.state !== "removed" && <button type="button" onClick={() => { setMenu(false); onAct("hide"); }} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-ink hover:bg-warm"><EyeOff size={15} />Remove from website</button>}
                {f.source === "built-in" && f.state === "edited" && <button type="button" onClick={() => { setMenu(false); onAct("revert"); }} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-ink hover:bg-warm"><RotateCcw size={15} />Undo my edits</button>}
                {f.source === "built-in" && f.state === "removed" && <button type="button" onClick={() => { setMenu(false); onAct("revert"); }} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-ink hover:bg-warm"><RotateCcw size={15} />Put back on website</button>}
                {f.source === "post" && <button type="button" onClick={() => { setMenu(false); onAct("delete"); }} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-red-deep hover:bg-bad-soft"><Trash2 size={15} />Delete</button>}
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="px-5 pb-4 pt-3">
        <h2 className="text-lg leading-snug">{n.title.en}</h2>
        <p className="mt-1.5 line-clamp-3 text-sm text-slate">{n.excerpt.en}</p>
        {(n.location || n.eventStart) && <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-slate">{n.eventStart && <span className="inline-flex items-center gap-1"><CalendarDays size={13} />{fmtDate(n.eventStart)}{n.eventEnd ? ` to ${fmtDate(n.eventEnd)}` : ""}</span>}{n.location && <span className="inline-flex items-center gap-1"><MapPin size={13} />{n.location}</span>}</p>}
      </div>
      {cover && (
        <button type="button" onClick={onEdit} disabled={f.state === "removed"} className="relative block w-full">
          <span className="sr-only">Edit "{n.title.en}"</span>
          <img src={cover} alt="" loading="lazy" className="aspect-[16/9] w-full object-cover" />
          {n.images.length > 1 && <span className="absolute bottom-3 right-3 rounded-full bg-navy-deep/80 px-2.5 py-1 text-xs font-semibold text-white">{n.images.length} photos</span>}
        </button>
      )}
    </article>
  );
}

function Composer({ open, onOpenChange, editing, onDone }: { open: boolean; onOpenChange: (o: boolean) => void; editing?: FeedItem; onDone: () => void }) {
  const { byId } = useMediaLibrary();
  const [d, setD] = useState<Draft>(() => (editing ? fromItem(editing.item, byId) : empty()));
  const [more, setMore] = useState(Boolean(editing && (editing.item.location || editing.item.eventStart || editing.item.title.pl)));
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [pickOpen, setPickOpen] = useState(false);
  const toast = useToast();
  const confirm = useConfirm();
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const dirty = JSON.stringify(d) !== JSON.stringify(editing ? fromItem(editing.item, byId) : empty());

  useEffect(() => { if (open && !editing) { setD(empty()); setErr(null); setMore(false); } }, [open, editing]);

  const addFiles = (files: FileList | File[]) => {
    const list = Array.from(files).filter((f) => f.type.startsWith("image/"));
    setD((x) => ({ ...x, photos: [...x.photos, ...list.map((file) => ({ file, preview: URL.createObjectURL(file), alt: "" }))] }));
  };
  const close = async (o: boolean) => {
    if (o) return onOpenChange(true);
    if (busy) return;
    if (dirty && !(await confirm({ title: "Discard this post?", body: "What you wrote will be lost.", confirm: "Discard", danger: true }))) return;
    onOpenChange(false);
  };

  const submit = async () => {
    setErr(null);
    if (!d.title.trim()) return setErr("Add a headline.");
    if (!d.text.trim()) return setErr("Write what happened.");
    if (!d.photos.length) return setErr("Add at least one photo. The first photo is the cover.");
    if (d.eventEnd && d.eventStart && d.eventEnd < d.eventStart) return setErr("The event cannot end before it starts.");
    try {
      const photos: { key: string; alt: string }[] = [];
      let i = 0;
      for (const p of d.photos) {
        i++;
        if (p.key) { photos.push({ key: p.key, alt: p.alt }); continue; }
        setBusy(`Uploading photo ${i} of ${d.photos.length}`);
        const m = await uploadImage(p.file!, p.alt);
        addToLibrary(m);
        photos.push({ key: `media/${m.id}`, alt: p.alt });
      }
      setBusy(editing ? "Saving" : "Posting");
      const hasPl = d.titlePl.trim() && d.textPl.trim();
      const item = {
        title: { en: d.title.trim(), pl: hasPl ? d.titlePl.trim() : null },
        excerpt: { en: d.excerpt.trim() || null, pl: hasPl ? d.excerptPl.trim() || null : null },
        body: { en: textToBlocks(d.text), pl: hasPl ? textToBlocks(d.textPl) : null },
        images: photos.map((p) => ({ key: p.key, alt: { en: p.alt || null, pl: null } })),
        category: d.category, date: d.date || today(), location: d.location.trim() || null,
        activity: d.activity || null, eventStart: d.eventStart || null, eventEnd: d.eventEnd || null, topics: d.topics,
        sourceUrl: editing?.item.sourceUrl ?? "",
      };
      if (editing) await api(`news/${editing.slug}`, { method: "PUT", json: { item, builtIn: editing.source === "built-in" } });
      else await api("news", { method: "POST", json: { item, reservedSlugs: BUILT_IN_SLUGS } });
      toast("ok", editing ? "Saved. The article is updated on the website." : "Posted. It is live on the website now.");
      onOpenChange(false);
      onDone();
    } catch (e) {
      setErr(e instanceof ApiError ? `Not posted (${e.code}). Please check the post and try again.` : e instanceof Error ? e.message : "Not posted. Please try again.");
    } finally { setBusy(null); }
  };

  const photoGrid = (
    <div className={`grid gap-2 ${d.photos.length === 1 ? "grid-cols-1" : d.photos.length === 2 ? "grid-cols-2" : "grid-cols-3"}`}>
      {d.photos.map((p, i) => (
        <div key={`${p.key ?? p.preview}-${i}`} className="group relative overflow-hidden rounded-lg bg-warm">
          <img src={p.preview} alt="" className={`w-full object-cover ${d.photos.length === 1 ? "aspect-[16/9]" : "aspect-square"}`} />
          {i === 0 && <span className="absolute left-2 top-2 rounded-full bg-navy-deep/85 px-2 py-0.5 text-[0.6875rem] font-semibold text-white">Cover</span>}
          <div className="absolute right-2 top-2 flex gap-1">
            {i > 0 && <button type="button" onClick={() => setD((x) => ({ ...x, photos: [x.photos[i], ...x.photos.filter((_, j) => j !== i)] }))} className="grid h-8 w-8 place-items-center rounded-full bg-white/95 text-navy shadow" aria-label="Make cover" title="Make cover"><Star size={14} /></button>}
            <button type="button" onClick={() => setD((x) => ({ ...x, photos: x.photos.filter((_, j) => j !== i) }))} className="grid h-8 w-8 place-items-center rounded-full bg-white/95 text-navy shadow" aria-label="Remove photo"><X size={15} /></button>
          </div>
          <input value={p.alt} onChange={(e) => setD((x) => ({ ...x, photos: x.photos.map((y, j) => (j === i ? { ...y, alt: e.target.value } : y)) }))} placeholder="Describe the photo (optional)"
            className="absolute inset-x-2 bottom-2 rounded-md bg-white/95 px-2 py-1 text-xs text-ink opacity-0 shadow transition-opacity placeholder:text-mute focus:opacity-100 group-hover:opacity-100" aria-label={`Description of photo ${i + 1}`} />
        </div>
      ))}
    </div>
  );

  return (
    <Modal open={open} onOpenChange={(o) => void close(o)} wide title={editing ? "Edit article" : "Create post"}
      footer={<>
        {busy && <span className="mr-auto text-sm text-slate">{busy}...</span>}
        <Button onClick={() => void close(false)} disabled={Boolean(busy)}>Cancel</Button>
        <Button variant="primary" size="lg" busy={Boolean(busy)} onClick={() => void submit()}>{editing ? "Save and publish" : "Post now"}</Button>
      </>}>
      <div
        className="grid gap-5"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files); }}
      >
        {err && <Notice tone="bad">{err}</Notice>}
        {editing?.source === "built-in" && <Notice tone="info">This article came from the original website. Your edits replace it on the website; you can undo them any time.</Notice>}
        <input className="w-full border-0 bg-transparent p-0 font-display text-2xl font-extrabold tracking-[-0.02em] text-navy placeholder:text-[#9aa7b4] focus:outline-none" placeholder="Headline" value={d.title} onChange={(e) => set("title", e.target.value)} aria-label="Headline" maxLength={300} />
        <AutoText value={d.text} onChange={(v) => set("text", v)} minRows={5} placeholder={"What happened? Leave an empty line between paragraphs.\nStart lines with - for a bullet list."} className="!border-0 !p-0 !text-[1.0625rem] !shadow-none" aria-label="Article text" />

        {d.photos.length > 0 ? photoGrid : null}
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line-soft px-4 py-3">
          <span className="mr-auto text-sm font-semibold text-ink">Add to your post</span>
          <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm font-semibold text-slate hover:bg-warm">
            <ImagePlus size={18} className="text-ok" />Upload photos
            <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ""; }} />
          </label>
          <button type="button" onClick={() => setPickOpen(true)} className="inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-slate hover:bg-warm"><Images size={18} className="text-info" />From library</button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1.5 text-[0.8125rem] font-semibold text-navy">Category
            <select className="input" value={d.category} onChange={(e) => set("category", e.target.value)}>{CATEGORIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          </label>
          <label className="grid gap-1.5 text-[0.8125rem] font-semibold text-navy">Date
            <input type="date" className="input" value={d.date} onChange={(e) => set("date", e.target.value)} />
          </label>
        </div>

        <button type="button" onClick={() => setMore((m) => !m)} className="inline-flex items-center gap-1.5 self-start text-sm font-semibold text-navy" aria-expanded={more}>
          <ChevronDown size={16} className={`transition-transform ${more ? "rotate-180" : ""}`} />More options: event details, summary, Polish version, topics
        </button>
        {more && (
          <div className="grid gap-5 rounded-xl bg-warm/60 p-5">
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="grid gap-1.5 text-[0.8125rem] font-semibold text-navy">Event type
                <select className="input" value={d.activity} onChange={(e) => set("activity", e.target.value)}>{ACTIVITIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
              </label>
              <label className="grid gap-1.5 text-[0.8125rem] font-semibold text-navy">Starts
                <input type="date" className="input" value={d.eventStart} onChange={(e) => set("eventStart", e.target.value)} />
              </label>
              <label className="grid gap-1.5 text-[0.8125rem] font-semibold text-navy">Ends (optional)
                <input type="date" className="input" value={d.eventEnd} onChange={(e) => set("eventEnd", e.target.value)} />
              </label>
            </div>
            <p className="-mt-2 text-xs text-mute">An event with a start date appears on the Events page: as upcoming until it ends, then under past events.</p>
            <label className="grid gap-1.5 text-[0.8125rem] font-semibold text-navy">Location
              <input className="input" value={d.location} onChange={(e) => set("location", e.target.value)} placeholder="For example Ascott BGC, Taguig" />
            </label>
            <label className="grid gap-1.5 text-[0.8125rem] font-semibold text-navy">Summary for lists and search engines (optional)
              <AutoText value={d.excerpt} onChange={(v) => set("excerpt", v)} minRows={2} placeholder="Left empty, the first paragraph is used." />
            </label>
            <fieldset>
              <legend className="mb-2 text-[0.8125rem] font-semibold text-navy">Show on these Trade and Investment pages</legend>
              <div className="flex flex-wrap gap-2">
                {TOPICS.map(([v, l]) => {
                  const on = d.topics.includes(v);
                  return <button key={v} type="button" onClick={() => set("topics", on ? d.topics.filter((t) => t !== v) : [...d.topics, v])} aria-pressed={on}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold ring-1 transition-colors ${on ? "bg-navy text-white ring-navy" : "bg-white text-slate ring-line hover:ring-navy/40"}`}>{l}</button>;
                })}
              </div>
            </fieldset>
            <div className="grid gap-3 border-t border-line pt-5">
              <p className="text-[0.8125rem] font-semibold text-navy">Polish version (optional)</p>
              <p className="-mt-2 text-xs text-mute">Without one, Polish visitors see the English article with a short notice.</p>
              <input className="input" value={d.titlePl} onChange={(e) => set("titlePl", e.target.value)} placeholder="Nagłówek" lang="pl" aria-label="Polish headline" />
              <AutoText value={d.textPl} onChange={(v) => set("textPl", v)} minRows={3} placeholder="Treść artykułu" lang="pl" aria-label="Polish text" />
              <AutoText value={d.excerptPl} onChange={(v) => set("excerptPl", v)} minRows={1} placeholder="Podsumowanie (opcjonalnie)" lang="pl" aria-label="Polish summary" />
            </div>
          </div>
        )}
      </div>
      <ImagePicker open={pickOpen} onOpenChange={setPickOpen} onPick={(key) => setD((x) => ({ ...x, photos: [...x.photos, { key, preview: thumb(key, 480, byId) ?? "", alt: "" }] }))} />
    </Modal>
  );
}
