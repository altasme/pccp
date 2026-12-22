import { Check, ImagePlus, Search, Upload } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import manifest from "../../src/content/image-manifest.json";
import { api } from "./api";
import { Button, Modal, Spinner, useToast } from "./ui";

export type MediaItem = { id: string; key?: string; filename: string; alt: string; widths: number[]; w: number; h: number; bytes: number; created_at?: string; created_by?: string };
type Entry = { widths: number[]; w: number; h: number; ratio: number };
const BUILT_IN = manifest as Record<string, Entry>;

/** The URL of an image at about the given width: built-in files (/assets/img) or uploads (/media). */
export function thumb(key: string, prefer = 480, media?: Record<string, MediaItem>): string | null {
  if (!key) return null;
  if (key.startsWith("hero/")) return `/assets/${key}-900.webp`;
  if (key.startsWith("media/")) {
    const m = media?.[key.slice(6)];
    const widths = m?.widths ?? [480];
    const w = widths.find((x) => x >= prefer) ?? widths[widths.length - 1];
    return `/${key}-${w}.webp`;
  }
  const e = BUILT_IN[key];
  if (!e) return null;
  const w = e.widths.find((x) => x >= prefer) ?? e.widths[e.widths.length - 1];
  return `/assets/img/${key}-${w}.webp`;
}

const TARGETS = [480, 960, 1600];

async function toWebp(bitmap: ImageBitmap, width: number): Promise<Blob> {
  const w = Math.min(width, bitmap.width);
  const h = Math.round((bitmap.height * w) / bitmap.width);
  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, w, h);
  return canvas.convertToBlob({ type: "image/webp", quality: w >= 1600 ? 0.8 : 0.82 });
}

/** Resizes one photo in the browser to WebP at 480, 960 and 1600 px wide (never upscaled) and uploads all sizes. */
export async function uploadImage(file: File, alt = ""): Promise<MediaItem> {
  if (!file.type.startsWith("image/")) throw new Error("Only image files can be uploaded.");
  if (file.size > 40_000_000) throw new Error("This file is larger than 40 MB.");
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const form = new FormData();
  const top = Math.min(bitmap.width, 1600);
  form.set("w", String(top));
  form.set("h", String(Math.round((bitmap.height * top) / bitmap.width)));
  form.set("filename", file.name.slice(0, 200));
  form.set("alt", alt);
  // Sizes larger than the original are skipped (no upscaling); the smallest is always made.
  for (const t of TARGETS) {
    if (t > bitmap.width && t !== TARGETS[0]) continue;
    form.set(`w${t}`, await toWebp(bitmap, t), `w${t}.webp`);
  }
  bitmap.close();
  const r = await api<{ item: MediaItem }>("media", { method: "POST", body: form });
  return r.item;
}

/** Uploaded images, loaded once and shared by every picker on the page. */
let cache: MediaItem[] | null = null;
const listeners = new Set<(m: MediaItem[]) => void>();
export function useMediaLibrary() {
  const [items, setItems] = useState<MediaItem[] | null>(cache);
  useEffect(() => {
    listeners.add(setItems);
    if (!cache) void refreshMedia();
    return () => { listeners.delete(setItems); };
  }, []);
  const byId = useMemo(() => Object.fromEntries((items ?? []).map((m) => [m.id, m])), [items]);
  return { items, byId };
}
export async function refreshMedia() {
  const r = await api<{ items: MediaItem[] }>("media");
  cache = r.items;
  listeners.forEach((l) => l(r.items));
  return r.items;
}
export function addToLibrary(m: MediaItem) {
  cache = [m, ...(cache ?? [])];
  listeners.forEach((l) => l(cache!));
}

const GROUPS: [string, string][] = [["gallery/", "Gallery"], ["news/", "News photos"], ["people/", "Portraits"]];

/** Choose an image: upload a new one, or pick from uploads and the built-in photo library. */
export function ImagePicker({ open, onOpenChange, onPick, current }: { open: boolean; onOpenChange: (o: boolean) => void; onPick: (key: string) => void; current?: string }) {
  const { items, byId } = useMediaLibrary();
  const [tab, setTab] = useState<"uploads" | "library">("uploads");
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const onFiles = useCallback(async (files: FileList | File[]) => {
    setBusy(true);
    try {
      let last: MediaItem | null = null;
      for (const f of Array.from(files)) { last = await uploadImage(f); addToLibrary(last); }
      if (last) { onPick(`media/${last.id}`); onOpenChange(false); toast("ok", "Image uploaded"); }
    } catch (e) { toast("bad", e instanceof Error ? e.message : "Upload failed"); }
    finally { setBusy(false); }
  }, [onPick, onOpenChange, toast]);

  const library = useMemo(() => {
    const keys = Object.keys(BUILT_IN).filter((k) => !q || k.toLowerCase().includes(q.toLowerCase()));
    return GROUPS.map(([p, label]) => [label, keys.filter((k) => k.startsWith(p))] as const).filter(([, ks]) => ks.length);
  }, [q]);
  const uploads = (items ?? []).filter((m) => !q || `${m.filename} ${m.alt}`.toLowerCase().includes(q.toLowerCase()));

  const tile = (key: string, label: string) => {
    const src = thumb(key, 480, byId);
    const active = key === current;
    return (
      <button key={key} type="button" onClick={() => { onPick(key); onOpenChange(false); }}
        className={`group relative overflow-hidden rounded-lg bg-warm text-left ring-2 transition ${active ? "ring-red" : "ring-transparent hover:ring-navy/40"}`}>
        {src && <img src={src} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" />}
        <span className="block truncate px-2 py-1.5 text-xs text-slate">{label}</span>
        {active && <span className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-red text-white"><Check size={14} /></span>}
      </button>
    );
  };

  return (
    <Modal open={open} onOpenChange={onOpenChange} wide title="Choose an image" description="Upload a new photo, or pick one already on the website. Uploads are resized automatically.">
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); if (e.dataTransfer.files.length) void onFiles(e.dataTransfer.files); }}
        className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border-2 border-dashed border-line bg-warm/60 px-5 py-4"
      >
        <div className="flex items-center gap-3 text-sm text-slate"><Upload size={18} className="text-navy" />Drop a photo here, or</div>
        <label className={`inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg bg-navy px-4 text-sm font-semibold text-white hover:bg-navy-deep ${busy ? "pointer-events-none opacity-60" : ""}`}>
          <ImagePlus size={16} />{busy ? "Uploading..." : "Upload from computer"}
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files && void onFiles(e.target.files)} disabled={busy} />
        </label>
      </div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg bg-warm p-1 text-sm font-semibold">
          {(["uploads", "library"] as const).map((t) => (
            <button key={t} type="button" onClick={() => setTab(t)} className={`rounded-md px-3 py-1.5 ${tab === t ? "bg-white text-navy shadow-sm" : "text-slate hover:text-navy"}`}>
              {t === "uploads" ? `Uploads${items ? ` (${items.length})` : ""}` : "Website photos"}
            </button>
          ))}
        </div>
        <label className="relative w-64 max-w-full">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
          <input className="input !pl-9" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search images" />
        </label>
      </div>
      {tab === "uploads" ? (
        items === null ? <Spinner /> : uploads.length ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{uploads.map((m) => tile(`media/${m.id}`, m.filename || "Uploaded image"))}</div>
        ) : <p className="py-10 text-center text-slate">No uploads yet. Upload a photo above, or choose from the website photos.</p>
      ) : (
        <div className="grid gap-6">
          {library.map(([label, keys]) => (
            <section key={label}>
              <h3 className="mb-3 text-sm">{label}</h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{keys.map((k) => tile(k, k.split("/").slice(-2).join(" / ")))}</div>
            </section>
          ))}
        </div>
      )}
    </Modal>
  );
}

/** A compact image field: preview, change and reset. */
export function ImageField({ value, defaultValue, onChange, label, allowEmpty }: { value: string; defaultValue?: string; onChange: (v: string) => void; label: string; allowEmpty?: boolean }) {
  const [open, setOpen] = useState(false);
  const { byId } = useMediaLibrary();
  const src = thumb(value, 480, byId);
  const changed = defaultValue !== undefined && value !== defaultValue;
  return (
    <div className="flex items-center gap-4">
      <button type="button" onClick={() => setOpen(true)} className="group relative h-20 w-28 flex-none overflow-hidden rounded-lg bg-warm ring-1 ring-line hover:ring-navy/50" aria-label={`Change ${label}`}>
        {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : <span className="grid h-full place-items-center text-xs text-mute">No image</span>}
      </button>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-navy">{label}</p>
        <p className="truncate text-xs text-mute">{value ? (value.startsWith("media/") ? byId[value.slice(6)]?.filename || "Uploaded image" : value) : "Official file"}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Button size="sm" onClick={() => setOpen(true)}>Change</Button>
          {changed && <Button size="sm" variant="ghost" onClick={() => onChange(defaultValue ?? "")}>Reset</Button>}
          {allowEmpty && value && !changed && defaultValue === undefined && <Button size="sm" variant="ghost" onClick={() => onChange("")}>Remove</Button>}
        </div>
      </div>
      <ImagePicker open={open} onOpenChange={setOpen} onPick={onChange} current={value} />
    </div>
  );
}
