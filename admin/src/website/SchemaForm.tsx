import { ArrowDown, ArrowUp, ChevronDown, Plus, Trash2 } from "lucide-react";
import { useId, useState } from "react";
import { ImageField } from "../media";
import { AutoText, Button } from "../ui";
import type { F } from "./registry";

type V = unknown;
type Rec = Record<string, unknown>;
const isObj = (v: V): v is Rec => Boolean(v) && typeof v === "object" && !Array.isArray(v);

function blank(f: F): V {
  switch (f.t) {
    case "text": return f.nullable ? null : "";
    case "loc": return { en: "", pl: f.nullable ? null : "" };
    case "locParas": return { en: [""], pl: null };
    case "paras": case "lines": return [];
    case "bool": return false;
    case "select": return f.options[0]?.[0] ?? "";
    case "date": return f.nullable ? null : new Date().toISOString().slice(0, 10);
    case "image": return f.nullable ? null : "";
    case "obj": return Object.fromEntries(Object.entries(f.fields).map(([k, x]) => [k, blank(x)]));
    case "list": return [];
    case "byLocale": return { en: blank(f.of), pl: null };
    default: return null;
  }
}

function LangPair({ en, pl, onEn, onPl, multiline, labelId }: { en: string; pl: string; onEn: (v: string) => void; onPl: (v: string) => void; multiline?: boolean; labelId: string }) {
  const box = (lang: "EN" | "PL", value: string, on: (v: string) => void) => (
    <div className="relative">
      <span className="pointer-events-none absolute left-2.5 top-2.5 z-[1] rounded bg-warm px-1.5 text-[0.6875rem] font-bold tracking-wide text-slate">{lang}</span>
      {multiline
        ? <AutoText value={value} onChange={on} className="!pl-12" minRows={2} aria-labelledby={labelId} aria-label={lang === "PL" ? "Polish" : "English"} lang={lang === "PL" ? "pl" : "en"} />
        : <input className="input !pl-12" value={value} onChange={(e) => on(e.target.value)} aria-label={lang === "PL" ? "Polish" : "English"} lang={lang === "PL" ? "pl" : "en"} />}
    </div>
  );
  return <div className="grid gap-2 lg:grid-cols-2">{box("EN", en, onEn)}{box("PL", pl, onPl)}</div>;
}

function Label({ id, children, hint, right }: { id?: string; children: React.ReactNode; hint?: string; right?: React.ReactNode }) {
  return (
    <div className="mb-1.5 flex items-start justify-between gap-3">
      <div>
        <p id={id} className="text-[0.8125rem] font-semibold text-navy">{children}</p>
        {hint && <p className="text-xs text-mute">{hint}</p>}
      </div>
      {right}
    </div>
  );
}

/** Paragraph lists: one textarea per paragraph, add and remove. */
function Paras({ value, onChange, multiline = true, lang }: { value: string[]; onChange: (v: string[]) => void; multiline?: boolean; lang?: string }) {
  return (
    <div className="grid gap-2">
      {value.map((p, i) => (
        <div key={i} className="flex gap-2">
          {multiline ? <AutoText value={p} onChange={(t) => onChange(value.map((x, j) => (j === i ? t : x)))} minRows={2} lang={lang} aria-label={`Paragraph ${i + 1}`} />
            : <input className="input" value={p} onChange={(e) => onChange(value.map((x, j) => (j === i ? e.target.value : x)))} lang={lang} aria-label={`Line ${i + 1}`} />}
          <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} className="grid h-10 w-10 flex-none place-items-center rounded-lg text-mute hover:bg-bad-soft hover:text-red-deep" aria-label="Remove"><Trash2 size={16} /></button>
        </div>
      ))}
      <div><Button size="sm" variant="ghost" icon={<Plus size={14} />} onClick={() => onChange([...value, ""])}>{multiline ? "Add paragraph" : "Add line"}</Button></div>
    </div>
  );
}

export function SchemaField({ f, value, onChange, defaultValue }: { f: F; value: V; onChange: (v: V) => void; defaultValue?: V }) {
  const id = useId();
  switch (f.t) {
    case "hidden": return null;
    case "text": {
      const v = (value as string | null) ?? "";
      const set = (t: string) => onChange(f.nullable && !t.trim() ? null : t);
      return (
        <div>
          <Label id={id} hint={f.hint}>{f.label}</Label>
          {f.multiline ? <AutoText value={v} onChange={set} minRows={2} aria-labelledby={id} /> : <input className={`input ${f.mono ? "font-mono text-[0.8125rem]" : ""}`} value={v} onChange={(e) => set(e.target.value)} aria-labelledby={id} />}
        </div>
      );
    }
    case "loc": {
      const o = isObj(value) ? value : null;
      if (f.nullable && !o) return (
        <div><Label hint={f.hint}>{f.label}</Label><Button size="sm" variant="ghost" icon={<Plus size={14} />} onClick={() => onChange({ en: "", pl: "" })}>Add {f.label.replace(/ \(optional\)$/, "").toLowerCase()}</Button></div>
      );
      const en = String(o?.en ?? ""), pl = String(o?.pl ?? "");
      const set = (k: "en" | "pl", t: string) => {
        const next = { en: o?.en ?? null, pl: o?.pl ?? null, [k]: t.length ? t : null };
        onChange(f.nullable && !next.en && !next.pl ? null : next);
      };
      return <div><Label id={id} hint={f.hint}>{f.label}</Label><LangPair labelId={id} en={en} pl={pl} onEn={(t) => set("en", t)} onPl={(t) => set("pl", t)} multiline={f.multiline} /></div>;
    }
    case "locParas": {
      const o = isObj(value) ? (value as { en: string[] | null; pl: string[] | null }) : null;
      if (f.nullable && !o) return (
        <div><Label hint={f.hint}>{f.label}</Label><Button size="sm" icon={<Plus size={14} />} onClick={() => onChange({ en: [""], pl: null })}>Add content</Button></div>
      );
      const side = (k: "en" | "pl", label: string) => (
        <div className="min-w-0 rounded-lg border border-line-soft bg-warm/40 p-3">
          <p className="mb-2 text-xs font-bold tracking-wide text-slate">{label}</p>
          {o?.[k] ? <Paras value={o[k]!} onChange={(v) => onChange({ ...o, [k]: v.length ? v : null })} lang={k} />
            : <Button size="sm" variant="ghost" icon={<Plus size={14} />} onClick={() => onChange({ en: o?.en ?? null, pl: o?.pl ?? null, [k]: [""] })}>Add {k === "pl" ? "Polish" : "English"}</Button>}
        </div>
      );
      return (
        <div>
          <Label hint={f.hint} right={f.nullable ? <Button size="sm" variant="danger-ghost" onClick={() => onChange(null)}>Clear</Button> : undefined}>{f.label}</Label>
          <div className="grid gap-3 lg:grid-cols-2">{side("en", "ENGLISH")}{side("pl", "POLISH")}</div>
        </div>
      );
    }
    case "paras": return <div><Label hint={f.hint}>{f.label}</Label><Paras value={(value as string[]) ?? []} onChange={onChange} /></div>;
    case "lines": {
      const v = Array.isArray(value) ? (value as string[]) : [];
      return (
        <div>
          <Label id={id} hint={f.hint}>{f.label}</Label>
          <AutoText value={v.join("\n")} onChange={(t) => { const lines = t.split("\n"); onChange(lines.some((l) => l.trim()) ? lines : []); }} minRows={2} aria-labelledby={id} />
        </div>
      );
    }
    case "bool": return (
      <label className="flex items-center gap-3 text-sm font-semibold text-navy">
        <input type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-[#142b45]" />{f.label}
      </label>
    );
    case "select": return (
      <div><Label id={id} hint={f.hint}>{f.label}</Label>
        <select className="input" value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} aria-labelledby={id}>{f.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      </div>
    );
    case "date": return (
      <div><Label id={id}>{f.label}</Label>
        <input type="date" className="input max-w-[12rem]" value={(value as string | null) ?? ""} onChange={(e) => onChange(e.target.value || (f.nullable ? null : ""))} aria-labelledby={id} />
      </div>
    );
    case "image": return <ImageField label={f.label} value={(value as string | null) ?? ""} onChange={(k) => onChange(k || (f.nullable ? null : ""))} allowEmpty={f.nullable} />;
    case "obj": {
      const o = isObj(value) ? value : null;
      if (f.nullable && !o) return <div>{f.label && <Label>{f.label}</Label>}<Button size="sm" icon={<Plus size={14} />} onClick={() => onChange(blank({ ...f, nullable: false }))}>Add {f.label?.toLowerCase()}</Button></div>;
      const body = (
        <div className="grid gap-5">
          {Object.entries(f.fields).map(([k, sub]) => (
            <SchemaField key={k} f={sub} value={o?.[k]} defaultValue={isObj(defaultValue) ? defaultValue[k] : undefined} onChange={(v) => onChange({ ...(o ?? {}), [k]: v })} />
          ))}
        </div>
      );
      if (!f.label) return body;
      return (
        <fieldset className="rounded-xl border border-line-soft p-4">
          <legend className="flex items-center gap-3 px-1 text-[0.8125rem] font-semibold text-navy">{f.label}
            {f.nullable && <button type="button" className="text-xs font-semibold text-red-deep hover:underline" onClick={() => onChange(null)}>Remove</button>}
          </legend>
          {body}
        </fieldset>
      );
    }
    case "list": return <ListField f={f} value={Array.isArray(value) ? value : []} onChange={onChange} />;
    case "byLocale": {
      const o = (isObj(value) ? value : { en: [], pl: null }) as Rec;
      return (
        <div className="grid gap-6">
          {(["en", "pl"] as const).map((k) => (
            <div key={k}>
              <p className="mb-3 text-xs font-bold tracking-wide text-slate">{k === "en" ? "ENGLISH" : "POLISH"}</p>
              {o[k] == null
                ? <Button size="sm" icon={<Plus size={14} />} onClick={() => onChange({ ...o, [k]: k === "pl" && Array.isArray(o.en) ? JSON.parse(JSON.stringify(o.en)) : [] })}>{k === "pl" ? "Add a Polish version (starts as a copy of the English)" : "Add English"}</Button>
                : <SchemaField f={f.of} value={o[k]} onChange={(v) => onChange({ ...o, [k]: v })} />}
              {k === "pl" && o.pl != null && <div className="mt-3"><Button size="sm" variant="danger-ghost" onClick={() => onChange({ ...o, pl: null })}>Remove the Polish version</Button></div>}
            </div>
          ))}
        </div>
      );
    }
  }
}

function ListField({ f, value, onChange }: { f: Extract<F, { t: "list" }>; value: unknown[]; onChange: (v: unknown[]) => void }) {
  const [open, setOpen] = useState<number | null>(value.length <= 1 ? 0 : null);
  const commit = (list: unknown[]) => onChange(f.order ? list.map((x, i) => (isObj(x) ? { ...x, order: i + 1 } : x)) : list);
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[i], next[j]] = [next[j], next[i]];
    commit(next);
    setOpen(j);
  };
  return (
    <div>
      {f.hint && <p className="mb-2 text-xs text-mute">{f.hint}</p>}
      <ol className="grid gap-2">
        {value.map((item, i) => {
          const isOpen = open === i;
          return (
            <li key={i} className={`overflow-hidden rounded-xl border bg-white transition-shadow ${isOpen ? "border-navy/25 shadow-sm" : "border-line-soft"}`}>
              <div className="flex items-center gap-2 px-3 py-2">
                <button type="button" onClick={() => setOpen(isOpen ? null : i)} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg px-1 py-1.5 text-left" aria-expanded={isOpen}>
                  <span className="grid h-7 w-7 flex-none place-items-center rounded-md bg-warm text-xs font-bold text-navy">{i + 1}</span>
                  <span className="truncate text-sm font-semibold text-ink">{f.title(item, i)}</span>
                  <ChevronDown size={16} className={`ml-auto flex-none text-mute transition-transform ${isOpen ? "rotate-180" : ""}`} />
                </button>
                {!f.fixed && (
                  <div className="flex flex-none items-center">
                    <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="grid h-8 w-8 place-items-center rounded-md text-mute hover:bg-warm hover:text-navy disabled:opacity-30" aria-label="Move up"><ArrowUp size={15} /></button>
                    <button type="button" onClick={() => move(i, 1)} disabled={i === value.length - 1} className="grid h-8 w-8 place-items-center rounded-md text-mute hover:bg-warm hover:text-navy disabled:opacity-30" aria-label="Move down"><ArrowDown size={15} /></button>
                    <button type="button" onClick={() => { commit(value.filter((_, j) => j !== i)); setOpen(null); }} className="grid h-8 w-8 place-items-center rounded-md text-mute hover:bg-bad-soft hover:text-red-deep" aria-label="Remove"><Trash2 size={15} /></button>
                  </div>
                )}
              </div>
              {isOpen && (
                <div className="border-t border-line-soft bg-warm/30 px-4 py-4">
                  <SchemaField f={f.item} value={item} onChange={(v) => commit(value.map((x, j) => (j === i ? v : x)))} />
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {!f.fixed && (
        <div className="mt-3">
          <Button size="sm" icon={<Plus size={14} />} onClick={() => { commit([...value, f.make ? f.make() : blank(f.item)]); setOpen(value.length); }}>Add {f.label === "People" ? "person" : f.label.replace(/s$/, "").toLowerCase()}</Button>
        </div>
      )}
    </div>
  );
}
