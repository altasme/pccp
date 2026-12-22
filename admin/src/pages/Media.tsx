import { Copy, ImagePlus, Search, Trash2, UploadCloud } from "lucide-react";
import { useState } from "react";
import { api } from "../api";
import { addToLibrary, refreshMedia, thumb, uploadImage, useMediaLibrary, type MediaItem } from "../media";
import { Button, Empty, PageHeader, Spinner, fmtDate, useConfirm, useToast } from "../ui";

const kb = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`);

export function Media() {
  const { items, byId } = useMediaLibrary();
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const toast = useToast();
  const confirm = useConfirm();

  const upload = async (files: FileList | File[]) => {
    const list = Array.from(files).filter((f) => f.type.startsWith("image/"));
    let done = 0;
    for (const f of list) {
      setBusy(`Uploading ${done + 1} of ${list.length}`);
      try { addToLibrary(await uploadImage(f)); done++; }
      catch (e) { toast("bad", `${f.name}: ${e instanceof Error ? e.message : "upload failed"}`); }
    }
    setBusy(null);
    if (done) toast("ok", done === 1 ? "Photo uploaded" : `${done} photos uploaded`);
  };
  const remove = async (m: MediaItem) => {
    if (!(await confirm({ title: "Delete this photo?", danger: true, confirm: "Delete photo", body: <>"{m.filename}" is removed from the library. If a page or article still uses it, that spot shows no photo until you choose another.</> }))) return;
    try { await api(`media/${m.id}`, { method: "DELETE" }); await refreshMedia(); toast("ok", "Photo deleted"); }
    catch { toast("bad", "Not deleted. Please try again."); }
  };

  const shown = (items ?? []).filter((m) => !q.trim() || `${m.filename} ${m.alt}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="px-6 py-8 lg:px-10"
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
      onDrop={(e) => { e.preventDefault(); setDrag(false); if (e.dataTransfer.files.length) void upload(e.dataTransfer.files); }}>
      <PageHeader title="Photos" description="Your uploaded photos. Use them on any page or in news posts. Photos are resized and compressed automatically on upload."
        actions={<label className={`inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg bg-navy px-4 text-sm font-semibold text-white hover:bg-navy-deep ${busy ? "pointer-events-none opacity-60" : ""}`}>
          <UploadCloud size={16} />{busy ?? "Upload photos"}
          <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { if (e.target.files) void upload(e.target.files); e.target.value = ""; }} />
        </label>} />

      <label className="relative mb-5 block max-w-sm">
        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
        <input className="input !pl-9" placeholder="Search by file name or description" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search photos" />
      </label>

      <div className={`rounded-2xl transition-colors ${drag ? "bg-info-soft ring-2 ring-info/40" : ""}`}>
        {!items ? <Spinner /> : shown.length === 0 ? (
          <div className="card"><Empty icon={<ImagePlus size={22} />} title={items.length ? "No photos match" : "No uploads yet"} body={items.length ? "Try another search." : "Drag photos here or use Upload photos. The website's original photos are always available in every image picker."} /></div>
        ) : (
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
            {shown.map((m) => (
              <li key={m.id} className="card group overflow-hidden">
                <div className="relative aspect-[4/3] bg-warm">
                  <img src={thumb(`media/${m.id}`, 480, byId) ?? ""} alt={m.alt} loading="lazy" className="h-full w-full object-cover" />
                  <div className="absolute right-2 top-2 flex gap-1 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
                    <button type="button" onClick={() => { void navigator.clipboard.writeText(`${location.origin}/media/${m.id}-${Math.max(...m.widths)}.webp`); toast("ok", "Link copied"); }} className="grid h-8 w-8 place-items-center rounded-full bg-white/95 text-navy shadow" aria-label="Copy link"><Copy size={14} /></button>
                    <button type="button" onClick={() => void remove(m)} className="grid h-8 w-8 place-items-center rounded-full bg-white/95 text-red-deep shadow" aria-label={`Delete ${m.filename}`}><Trash2 size={14} /></button>
                  </div>
                </div>
                <div className="px-3 py-2.5">
                  <p className="truncate text-sm font-medium text-ink" title={m.filename}>{m.filename}</p>
                  <p className="text-xs text-mute">{m.w} × {m.h} · {kb(m.bytes)}{m.created_at ? ` · ${fmtDate(m.created_at)}` : ""}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      {busy && <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2"><Button variant="navy" busy>{busy}</Button></div>}
    </div>
  );
}
