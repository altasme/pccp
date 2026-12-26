// Right-hand panel of the form builder: the settings of the selected question, section or step.
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ChevronRight, Copy, Lock, Plus, Trash2, X } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { maxOf, newId, takenIds, typeOptions, type Field, type FieldType, type FormDefinition, type Loc, type Option, type Section } from "../../../src/lib/form-schema";
import { Badge, Button } from "../ui";
import { ICON, pick, type Lang } from "./shared";
import { SWITCHABLE, TYPE_NAME, changeType, locate, newOption, setOptions, updateField, updateSection, updateStep, type Selection } from "./ops";

type Props = {
  def: FormDefinition; sel: Selection; lang: Lang;
  change: (d: FormDefinition, key?: string) => void;
  onRemove: (id: string) => void; onDuplicate: (id: string) => void; onMoveStep: (id: string, d: number) => void;
  overview: ReactNode;
};

export function FormProps(p: Props) {
  const l = p.sel ? locate(p.def, p.sel.id) : null;
  if (!l) return <>{p.overview}</>;
  if (l.kind === "field") return <FieldProps {...p} field={l.field} />;
  if (l.kind === "section") return <SectionProps {...p} sec={l.sec} inReview={l.step.kind === "review"} />;
  return <StepProps {...p} index={l.si} />;
}

/* ---------- Building blocks ---------- */
function Group({ title, children, defaultOpen = true, aside }: { title: string; children: ReactNode; defaultOpen?: boolean; aside?: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="border-t border-line-soft">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center gap-2 px-5 py-3 text-left">
        <ChevronRight size={15} className={`text-mute transition-transform ${open ? "rotate-90" : ""}`} />
        <span className="flex-1 text-[0.8125rem] font-bold uppercase tracking-[0.06em] text-navy">{title}</span>
        {aside}
      </button>
      {open && <div className="grid gap-4 px-5 pb-5">{children}</div>}
    </section>
  );
}

/** A text box for one language of a bilingual text. In Polish it shows the English text to translate from. */
function LocInput({ label, value, lang, onChange, long, required, hint, placeholder }:
  { label: string; value: Loc | undefined; lang: Lang; onChange: (l: Loc) => void; long?: boolean; required?: boolean; hint?: string; placeholder?: string }) {
  const id = useId();
  const v = value ?? { en: "", pl: "" };
  const cur = v[lang];
  const set = (s: string) => onChange({ ...v, [lang]: s });
  const missing = lang === "pl" && v.en.trim() && !v.pl.trim();
  const ph = lang === "pl" ? (v.en ? `English: ${v.en}` : placeholder) : placeholder;
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="flex items-center gap-2 text-[0.8125rem] font-semibold text-navy">
        {label}{required && lang === "en" && <span className="text-red" aria-hidden>*</span>}
        <span className="ml-auto rounded bg-warm px-1.5 text-[0.6875rem] font-bold uppercase text-mute">{lang}</span>
      </label>
      {long
        ? <textarea id={id} className="input min-h-[4.5rem] resize-y" rows={3} value={cur} placeholder={ph} onChange={(e) => set(e.target.value)} aria-invalid={required && lang === "en" && !cur.trim() ? true : undefined} />
        : <input id={id} className="input" value={cur} placeholder={ph} onChange={(e) => set(e.target.value)} aria-invalid={required && lang === "en" && !cur.trim() ? true : undefined} />}
      {missing ? <p className="text-xs text-warn">Not translated yet. Polish visitors see the English text.</p> : hint ? <p className="text-xs text-mute">{hint}</p> : null}
    </div>
  );
}

function Toggle({ label, checked, onChange, disabled, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; hint?: string }) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4">
      <label htmlFor={id} className={`text-sm ${disabled ? "text-mute" : "text-ink"}`}>
        <span className="font-semibold">{label}</span>{hint && <span className="mt-0.5 block text-xs font-normal text-mute">{hint}</span>}
      </label>
      <button id={id} type="button" role="switch" aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-6 w-11 flex-none rounded-full transition-colors disabled:opacity-50 ${checked ? "bg-navy" : "bg-line"}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-[left] ${checked ? "left-[1.375rem]" : "left-0.5"}`} />
      </button>
    </div>
  );
}

function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="grid gap-1.5">
      <span className="text-[0.8125rem] font-semibold text-navy">{label}</span>
      <div role="group" aria-label={label} className="grid grid-flow-col gap-1 rounded-lg bg-warm p-1">
        {options.map(([v, text]) => (
          <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)}
            className={`h-8 rounded-md text-[0.8125rem] font-semibold transition-colors ${value === v ? "bg-white text-navy shadow-sm" : "text-slate hover:text-navy"}`}>{text}</button>
        ))}
      </div>
    </div>
  );
}

/** Membership types as chips: "everyone" when none is picked. */
function TypeChips({ def, value, onChange, label, allText }: { def: FormDefinition; value: string[] | undefined; onChange: (v: string[] | undefined) => void; label: string; allText: string }) {
  const types = typeOptions(def);
  const list = value ?? [];
  const toggle = (id: string) => { const n = list.includes(id) ? list.filter((x) => x !== id) : [...list, id]; onChange(n.length ? n : undefined); };
  return (
    <div className="grid gap-1.5">
      <span className="text-[0.8125rem] font-semibold text-navy">{label}</span>
      <div className="flex flex-wrap gap-1.5">
        <button type="button" aria-pressed={!list.length} onClick={() => onChange(undefined)}
          className={`rounded-full border px-3 py-1 text-[0.8125rem] font-semibold ${!list.length ? "border-navy bg-navy text-white" : "border-line text-slate hover:border-navy/40"}`}>{allText}</button>
        {types.map((t) => (
          <button key={t.id} type="button" aria-pressed={list.includes(t.id)} onClick={() => toggle(t.id)}
            className={`rounded-full border px-3 py-1 text-[0.8125rem] font-semibold ${list.includes(t.id) ? "border-navy bg-navy text-white" : "border-line text-slate hover:border-navy/40"}`}>{t.label.en}</button>
        ))}
      </div>
    </div>
  );
}

function NumberInput({ label, value, onChange, min, max, hint }: { label: string; value: number | undefined; onChange: (v: number | undefined) => void; min?: number; max?: number; hint?: string }) {
  const id = useId();
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-[0.8125rem] font-semibold text-navy">{label}</label>
      <input id={id} className="input" inputMode="numeric" value={value ?? ""} placeholder="No limit"
        onChange={(e) => { const s = e.target.value.trim(); if (!s) return onChange(undefined); const n = Number(s); if (Number.isFinite(n)) onChange(Math.max(min ?? -1e9, Math.min(max ?? 1e9, Math.round(n)))); }} />
      {hint && <p className="text-xs text-mute">{hint}</p>}
    </div>
  );
}

function Header({ icon, kind, title, actions, children }: { icon: ReactNode; kind: string; title: string; actions?: ReactNode; children?: ReactNode }) {
  return (
    <div className="px-5 pb-4 pt-5">
      <div className="flex items-center gap-3">
        <span className="grid h-9 w-9 flex-none place-items-center rounded-lg bg-navy text-white">{icon}</span>
        <div className="min-w-0 flex-1">
          <p className="text-[0.6875rem] font-bold uppercase tracking-[0.08em] text-mute">{kind}</p>
          <p className="truncate text-sm font-semibold text-ink">{title}</p>
        </div>
        {actions}
      </div>
      {children}
    </div>
  );
}

/* ---------- Question ---------- */
function FieldProps({ def, field: f, lang, change, onRemove, onDuplicate }: Props & { field: Field }) {
  const up = (patch: Partial<Field>, key?: string) => change(updateField(def, f.id, patch), key ? `${f.id}:${key}` : undefined);
  const text = ["text", "textarea", "email", "phone", "url"].includes(f.type);
  const choice = ["select", "radio", "checkboxes", "membershipType"].includes(f.type);
  const group = SWITCHABLE.find((g) => g.includes(f.type));
  const types = typeOptions(def);
  const isType = f.type === "membershipType";
  return (
    <div>
      <Header icon={ICON[f.type]} kind={TYPE_NAME[f.type]} title={pick(f.label, lang) || "Untitled"}
        actions={<>
          {!isType && <button type="button" aria-label="Duplicate" title="Duplicate (Ctrl+D)" onClick={() => onDuplicate(f.id)} className="grid h-8 w-8 place-items-center rounded-lg text-slate hover:bg-warm hover:text-navy"><Copy size={15} /></button>}
          {!f.system && <button type="button" aria-label="Remove" title="Remove (Delete)" onClick={() => onRemove(f.id)} className="grid h-8 w-8 place-items-center rounded-lg text-slate hover:bg-bad-soft hover:text-red-deep"><Trash2 size={15} /></button>}
        </>}>
        {f.system && (
          <p className="mt-3 flex gap-2 rounded-lg bg-warm px-3 py-2.5 text-xs text-slate"><Lock size={14} className="mt-0.5 flex-none text-mute" />
            {isType ? "The fee and the payment screen depend on this question. You can rename the types, describe them, and add or remove types." : "PCCP needs this answer to review the application and contact the applicant. You can change its wording and position, not remove it."}
          </p>
        )}
      </Header>

      <Group title={f.type === "content" ? "Text" : "Question"}>
        <LocInput label={f.type === "content" ? "Text shown to applicants" : f.type === "consent" ? "Statement to agree to" : "Question"} value={f.label} lang={lang} long={f.type === "content" || f.type === "consent" || f.label.en.length > 60} required onChange={(v) => up({ label: v }, `label-${lang}`)} />
        {f.type !== "content" && <LocInput label="Help text" value={f.help} lang={lang} long hint="Shown under the question. Optional." onChange={(v) => up({ help: v.en || v.pl ? v : undefined }, `help-${lang}`)} />}
        {(text || f.type === "select" || f.type === "number") && f.type !== "textarea" && <LocInput label="Placeholder" value={f.placeholder} lang={lang} hint="Example text inside the empty box. Optional." onChange={(v) => up({ placeholder: v.en || v.pl ? v : undefined }, `ph-${lang}`)} />}
        {f.type === "consent" && <Toggle label="Link to the Privacy Policy" checked={!!f.privacyLink} disabled={f.system === "privacyConsent"} onChange={(v) => up({ privacyLink: v || undefined })} hint="Adds a link at the end of the statement." />}
      </Group>

      {choice && (
        <Group title={isType ? "Membership types" : "Choices"} aside={<Badge tone="neutral">{f.options?.length ?? 0}</Badge>}>
          <OptionsEditor def={def} field={f} lang={lang} change={change} />
        </Group>
      )}

      {f.type !== "content" && (
        <Group title="Rules">
          {!isType && <Toggle label="Required" checked={f.required} disabled={!!f.system} onChange={(v) => up({ required: v, optionalFor: v ? f.optionalFor : undefined })}
            hint={f.system ? "Always required." : f.type === "consent" ? "Applicants must tick it to send the form." : "Applicants must answer before continuing."} />}
          {group && !f.system && (
            <div className="grid gap-1.5">
              <label htmlFor={`type-${f.id}`} className="text-[0.8125rem] font-semibold text-navy">Answer type</label>
              <select id={`type-${f.id}`} className="input" value={f.type} onChange={(e) => change(changeType(def, f.id, e.target.value as FieldType))}>
                {group.map((t) => <option key={t} value={t}>{TYPE_NAME[t]}</option>)}
              </select>
            </div>
          )}
          {text && <NumberInput label="Character limit" value={f.max} min={1} max={f.type === "textarea" ? 6000 : 500} onChange={(v) => up({ max: v ?? maxOf({ ...f, max: undefined }) })} hint={`Up to ${f.type === "textarea" ? "6,000" : "500"}.`} />}
          {f.type === "number" && <div className="grid grid-cols-2 gap-3"><NumberInput label="Smallest" value={f.min} onChange={(v) => up({ min: v })} /><NumberInput label="Largest" value={f.max} onChange={(v) => up({ max: v })} /></div>}
          {f.type === "textarea" && <NumberInput label="Box height (lines)" value={f.rows} min={2} max={12} onChange={(v) => up({ rows: v })} />}
          {!isType && f.type !== "consent" && <Segmented label="Width" value={f.width === "half" ? "half" : "full"} options={[["full", "Full width"], ["half", "Half width"]]} onChange={(v) => up({ width: v })} />}
        </Group>
      )}

      {!isType && types.length > 1 && (
        <Group title="Who sees it" defaultOpen={!!(f.showFor?.length || f.optionalFor?.length)}>
          {f.system ? <p className="text-xs text-mute">Every applicant answers this question.</p> : (
            <>
              <TypeChips def={def} label="Show this question to" allText="Everyone" value={f.showFor} onChange={(v) => up({ showFor: v })} />
              {f.required && f.type !== "consent" && <TypeChips def={def} label="Optional for" allText="Nobody" value={f.optionalFor} onChange={(v) => up({ optionalFor: v })} />}
            </>
          )}
        </Group>
      )}

      {!isType && f.type !== "content" && types.length > 1 && (
        <Group title="Wording per membership type" defaultOpen={!!(f.labelFor && Object.keys(f.labelFor).length)}>
          <p className="text-xs text-mute">Leave empty to use the main question. For example "Company name" for corporate members and "Name of the institution" for partners.</p>
          {types.map((t) => (
            <LocInput key={t.id} label={t.label.en} value={f.labelFor?.[t.id]} lang={lang} placeholder={pick(f.label, lang)}
              onChange={(v) => { const m = { ...(f.labelFor ?? {}) }; if (v.en || v.pl) m[t.id] = v; else delete m[t.id]; up({ labelFor: Object.keys(m).length ? m : undefined }, `lf-${t.id}-${lang}`); }} />
          ))}
        </Group>
      )}

      <Group title="Details" defaultOpen={false}>
        <p className="text-xs text-mute">Answers are stored under the key <span className="rounded bg-warm px-1 font-mono text-ink">{f.id}</span>. It never changes, so exports and old applications stay readable.</p>
      </Group>
    </div>
  );
}

function OptionsEditor({ def, field: f, lang, change }: { def: FormDefinition; field: Field; lang: Lang; change: Props["change"] }) {
  const opts = f.options ?? [];
  const isType = f.type === "membershipType";
  const set = (o: Option[], key?: string) => change(setOptions(def, f.id, o), key ? `${f.id}:opt:${key}` : undefined);
  const move = (i: number, d: number) => { const j = i + d; if (j < 0 || j >= opts.length) return; const n = [...opts]; [n[i], n[j]] = [n[j], n[i]]; set(n); };
  const [paste, setPaste] = useState(false);
  const [bulk, setBulk] = useState("");
  return (
    <div className="grid gap-2">
      <ol className="grid gap-2">
        {opts.map((o, i) => (
          <li key={o.id} className="rounded-lg border border-line-soft p-2">
            <div className="flex items-center gap-1.5">
              <span className={`h-4 w-4 flex-none border border-[#7A8899] ${f.type === "checkboxes" ? "rounded" : "rounded-full"}`} aria-hidden />
              <input className="input h-9 py-1.5" aria-label={`Choice ${i + 1}`} value={o.label[lang]} placeholder={lang === "pl" ? o.label.en : `Choice ${i + 1}`}
                onChange={(e) => set(opts.map((x) => (x.id === o.id ? { ...x, label: { ...x.label, [lang]: e.target.value } } : x)), `${o.id}-${lang}`)} />
              <span className="flex flex-none">
                <button type="button" aria-label="Move choice up" disabled={i === 0} onClick={() => move(i, -1)} className="grid h-8 w-7 place-items-center rounded text-mute hover:text-navy disabled:opacity-30"><ArrowUp size={14} /></button>
                <button type="button" aria-label="Move choice down" disabled={i === opts.length - 1} onClick={() => move(i, 1)} className="grid h-8 w-7 place-items-center rounded text-mute hover:text-navy disabled:opacity-30"><ArrowDown size={14} /></button>
                <button type="button" aria-label="Remove choice" disabled={opts.length <= 1} onClick={() => set(opts.filter((x) => x.id !== o.id))} className="grid h-8 w-7 place-items-center rounded text-mute hover:text-red-deep disabled:opacity-30"><X size={14} /></button>
              </span>
            </div>
            {(isType || o.description) && (
              <input className="input mt-1.5 h-9 py-1.5 text-[0.8125rem]" aria-label={`Description of choice ${i + 1}`} value={o.description?.[lang] ?? ""} placeholder={lang === "pl" && o.description?.en ? o.description.en : "Short description (optional)"}
                onChange={(e) => set(opts.map((x) => (x.id === o.id ? { ...x, description: { en: x.description?.en ?? "", pl: x.description?.pl ?? "", [lang]: e.target.value } } : x)), `${o.id}-d-${lang}`)} />
            )}
          </li>
        ))}
      </ol>
      {isType && <p className="text-xs text-mute">Every type has the same fee. Removing a type does not change applications that chose it.</p>}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" icon={<Plus size={14} />} onClick={() => set([...opts, newOption(def, opts.length + 1)])}>Add {isType ? "type" : "choice"}</Button>
        {!isType && <Button size="sm" variant="ghost" onClick={() => setPaste((x) => !x)}>Paste a list</Button>}
      </div>
      {paste && (
        <div className="grid gap-2 rounded-lg bg-warm p-3">
          <label className="text-[0.8125rem] font-semibold text-navy" htmlFor={`bulk-${f.id}`}>One choice per line, in English</label>
          <textarea id={`bulk-${f.id}`} className="input min-h-[6rem]" value={bulk} onChange={(e) => setBulk(e.target.value)} placeholder={"Small\nMedium\nLarge"} />
          <div className="flex gap-2">
            <Button size="sm" variant="navy" disabled={!bulk.trim()} onClick={() => {
              const taken = takenIds(def);
              const added: Option[] = bulk.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 40).map((line) => {
                const id = newId("o", taken); taken.add(id); return { id, label: { en: line, pl: "" } };
              });
              // Placeholder choices ("Option 1") are replaced by the pasted list.
              set([...opts.filter((o) => o.label.en.trim() && !/^Option \d+$/.test(o.label.en)), ...added]); setBulk(""); setPaste(false);
            }}>Add these choices</Button>
            <Button size="sm" variant="ghost" onClick={() => setPaste(false)}>Cancel</Button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- Section ---------- */
function SectionProps({ def, sec, lang, change, onRemove, onDuplicate, inReview }: Props & { sec: Section; inReview: boolean }) {
  const up = (patch: Partial<Section>, key?: string) => change(updateSection(def, sec.id, patch), key ? `${sec.id}:${key}` : undefined);
  const types = typeOptions(def);
  const locked = sec.fields.some((f) => f.system);
  return (
    <div>
      <Header icon={ICON.section} kind="Section" title={pick(sec.title, lang) || "Section without a title"}
        actions={<>
          <button type="button" aria-label="Duplicate section" onClick={() => onDuplicate(sec.id)} className="grid h-8 w-8 place-items-center rounded-lg text-slate hover:bg-warm hover:text-navy"><Copy size={15} /></button>
          <button type="button" aria-label="Remove section" disabled={locked} title={locked ? "Holds a question the form needs" : "Remove section"} onClick={() => onRemove(sec.id)} className="grid h-8 w-8 place-items-center rounded-lg text-slate hover:bg-bad-soft hover:text-red-deep disabled:opacity-40"><Trash2 size={15} /></button>
        </>} />
      <Group title="Section">
        <LocInput label="Title" value={sec.title} lang={lang} hint="Optional. Without a title the questions follow the one before." onChange={(v) => up({ title: v.en || v.pl ? v : undefined }, `t-${lang}`)} />
        <LocInput label="Description" value={sec.description} lang={lang} long hint="Optional. Shown under the title." onChange={(v) => up({ description: v.en || v.pl ? v : undefined }, `d-${lang}`)} />
      </Group>
      {!inReview && (
        <Group title="Optional section" defaultOpen={!!sec.toggle}>
          <Toggle label="Applicants open it with a tick box" checked={!!sec.toggle} hint="For questions only some applicants need, like a second contact person."
            onChange={(v) => up({ toggle: v ? { en: "Add this information", pl: "" } : undefined })} />
          {sec.toggle && <LocInput label="Tick box text" value={sec.toggle} lang={lang} required onChange={(v) => up({ toggle: v }, `tg-${lang}`)} />}
          {sec.toggle && locked && <p className="text-xs text-warn">This section holds a question the form needs: applicants who leave the box unticked skip it. Move that question to another section.</p>}
        </Group>
      )}
      {types.length > 1 && !inReview && (
        <>
          <Group title="Who sees it" defaultOpen={!!sec.showFor?.length}>
            <TypeChips def={def} label="Show this section to" allText="Everyone" value={sec.showFor} onChange={(v) => up({ showFor: v })} />
          </Group>
          <Group title="Title per membership type" defaultOpen={!!(sec.titleFor && Object.keys(sec.titleFor).length)}>
            {types.map((t) => (
              <LocInput key={t.id} label={t.label.en} value={sec.titleFor?.[t.id]} lang={lang} placeholder={pick(sec.title, lang)}
                onChange={(v) => { const m = { ...(sec.titleFor ?? {}) }; if (v.en || v.pl) m[t.id] = v; else delete m[t.id]; up({ titleFor: Object.keys(m).length ? m : undefined }, `tf-${t.id}-${lang}`); }} />
            ))}
          </Group>
        </>
      )}
    </div>
  );
}

/* ---------- Step ---------- */
function StepProps({ def, index, lang, change, onRemove, onMoveStep }: Props & { index: number }) {
  const s = def.steps[index];
  const review = s.kind === "review";
  const up = (patch: Partial<typeof s>, key?: string) => change(updateStep(def, s.id, patch), key ? `${s.id}:${key}` : undefined);
  const locked = s.sections.some((x) => x.fields.some((f) => f.system));
  return (
    <div>
      <Header icon={<span className="text-sm font-bold">{index + 1}</span>} kind={review ? "Last step" : `Step ${index + 1}`} title={pick(s.title, lang) || "Untitled step"}
        actions={!review ? <>
          <button type="button" aria-label="Move step earlier" disabled={index === 0} onClick={() => onMoveStep(s.id, -1)} className="grid h-8 w-8 place-items-center rounded-lg text-slate hover:bg-warm hover:text-navy disabled:opacity-30"><ArrowLeft size={15} /></button>
          <button type="button" aria-label="Move step later" disabled={index >= def.steps.length - 2} onClick={() => onMoveStep(s.id, 1)} className="grid h-8 w-8 place-items-center rounded-lg text-slate hover:bg-warm hover:text-navy disabled:opacity-30"><ArrowRight size={15} /></button>
          <button type="button" aria-label="Remove step" disabled={locked} title={locked ? "Holds a question the form needs" : "Remove step"} onClick={() => onRemove(s.id)} className="grid h-8 w-8 place-items-center rounded-lg text-slate hover:bg-bad-soft hover:text-red-deep disabled:opacity-40"><Trash2 size={15} /></button>
        </> : null}>
        {review && <p className="mt-3 rounded-lg bg-warm px-3 py-2.5 text-xs text-slate">Applicants see all their answers here to check them, then agree to the statements and send. It always comes last, before payment.</p>}
      </Header>
      <Group title="Step">
        <LocInput label="Title" value={s.title} lang={lang} required onChange={(v) => up({ title: v }, `t-${lang}`)} hint="Shown in the progress list and as the heading." />
        <LocInput label="Introduction" value={s.intro} lang={lang} long hint="One or two sentences under the heading. Optional." onChange={(v) => up({ intro: v }, `i-${lang}`)} />
      </Group>
    </div>
  );
}
