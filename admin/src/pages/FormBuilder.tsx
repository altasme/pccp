import {
  ArrowDown, ArrowUp, Calendar, CheckSquare, ChevronDown, CircleDot, Copy, Eye, GripVertical, History, Layers,
  Banknote, ExternalLink, Landmark, Lock, Monitor, PencilRuler, Plus, Redo2, RotateCcw, Smartphone, SquareCheck, Trash2, Undo2, Upload, X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { DEFAULT_FEE_CENTAVOS, FEE_LIMITS, feeOf, takenIds, typeOptions, type Field, type FieldType, type FormDefinition, type Loc, type Section } from "../../../src/lib/form-schema";
import { api, ApiError } from "../api";
import {
  PALETTE, TYPE_NAME, blankField, blankSection, blankStep, changes, duplicateItem, insertField, insertSection, insertStep, issues, locate,
  moveField, moveSection, moveStep, nudgeField, removeItem, untranslated, type Issue, type Selection,
} from "../form/ops";
import { FormProps } from "../form/FormProps";
import { ICON, pick, type Lang } from "../form/shared";
import { Badge, Button, Modal, Notice, Spinner, fmtDate, fmtRelative, useConfirm, useToast } from "../ui";
import { MembershipTabs } from "./Membership";

type Live = { revision: number; definition: FormDefinition; publishedAt: string | null; publishedBy: string | null };
type Loaded = { live: Live; builtIn: FormDefinition; draft: { definition: FormDefinition; baseRevision: number; updatedAt: string; updatedBy: string } | null; applicationsByRevision: { revision: number; n: number }[] };
type Version = { version: number; summary: string; published_at: string; published_by: string };
const PREVIEW_MESSAGE = "pccp-form-preview";

const missingPl = (l: Loc | undefined, lang: Lang) => lang === "pl" && !!l?.en.trim() && !l.pl.trim();
const typing = (e: KeyboardEvent) => { const t = e.target as HTMLElement | null; return !!t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)); };

export function FormBuilder() {
  const toast = useToast();
  const confirm = useConfirm();
  const [data, setData] = useState<Loaded | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [def, setDef] = useState<FormDefinition | null>(null);
  const [past, setPast] = useState<FormDefinition[]>([]);
  const [future, setFuture] = useState<FormDefinition[]>([]);
  const lastKey = useRef<{ key: string; at: number } | null>(null);
  const [sel, setSel] = useState<Selection>(null);
  const [stepIdx, setStepIdx] = useState(0); // def.steps.length means the payment screen
  const navigate = useNavigate();
  const [lang, setLang] = useState<Lang>("en");
  const [view, setView] = useState<"edit" | "preview">("edit");
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [save, setSave] = useState<"idle" | "pending" | "saving" | "saved" | "error">("idle");
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [publishOpen, setPublishOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [drag, setDrag] = useState<{ kind: "new"; type: FieldType | "section" } | { kind: "move"; id: string } | null>(null);
  const [drop, setDrop] = useState<{ sectionId: string; index: number } | null>(null);
  const frame = useRef<HTMLIFrameElement>(null);

  const load = useCallback(async () => {
    setLoadError(false);
    try {
      const r = await api<Loaded>("form");
      setData(r);
      setDef(r.draft?.definition ?? r.live.definition);
      setSavedAt(r.draft?.updatedAt ?? null);
      setPast([]); setFuture([]); setSave("idle");
    } catch { setLoadError(true); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  // On narrow screens the step tabs scroll sideways: keep the current one in view.
  useEffect(() => { document.querySelector<HTMLElement>('[aria-label="Steps of the form"] [aria-selected="true"]')?.scrollIntoView({ block: "nearest", inline: "nearest" }); }, [stepIdx]);

  /** Every edit goes through here: it keeps the undo history (typing in one box counts as one step) and autosaves. */
  const change = useCallback((next: FormDefinition, key?: string) => {
    setDef((cur) => {
      if (!cur) return next;
      const now = Date.now();
      const coalesce = key && lastKey.current?.key === key && now - lastKey.current.at < 1500;
      lastKey.current = key ? { key, at: now } : null;
      if (!coalesce) { setPast((p) => [...p.slice(-99), cur]); }
      setFuture([]);
      return next;
    });
    setSave("pending");
  }, []);
  const undo = useCallback(() => {
    if (!past.length || !def) return;
    setFuture((f) => [def, ...f]); setDef(past[past.length - 1]); setPast((p) => p.slice(0, -1)); lastKey.current = null; setSave("pending");
  }, [past, def]);
  const redo = useCallback(() => {
    if (!future.length || !def) return;
    setPast((p) => [...p, def]); setDef(future[0]); setFuture((f) => f.slice(1)); lastKey.current = null; setSave("pending");
  }, [future, def]);

  // Autosave the draft a moment after the last change.
  useEffect(() => {
    if (save !== "pending" || !def || !data) return;
    const id = window.setTimeout(async () => {
      setSave("saving");
      try {
        const r = await api<{ updatedAt: string }>("form/draft", { method: "POST", json: { definition: def, baseRevision: data.live.revision } });
        setSavedAt(r.updatedAt); setSave("saved");
      } catch { setSave("error"); }
    }, 1200);
    return () => window.clearTimeout(id);
  }, [save, def, data]);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (save === "pending" || save === "saving") { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [save]);

  // Keep the step shown in line with the selection, and the selection valid after undo.
  useEffect(() => {
    if (!def) return;
    if (sel && !locate(def, sel.id)) setSel(null);
    if (stepIdx > def.steps.length) setStepIdx(def.steps.length - 1);
  }, [def, sel, stepIdx]);
  const select = (s: Selection) => {
    setSel(s);
    if (s && def) { const l = locate(def, s.id); if (l) setStepIdx(l.si); }
  };

  // The preview frame shows the real Apply page; it gets the form as it is edited.
  const postPreview = useCallback(() => {
    if (def && frame.current?.contentWindow) frame.current.contentWindow.postMessage({ type: PREVIEW_MESSAGE, definition: def, step: stepIdx }, window.location.origin);
  }, [def, stepIdx]);
  useEffect(() => { if (view === "preview") postPreview(); }, [view, postPreview]);
  useEffect(() => {
    const onMsg = (e: MessageEvent) => { if (e.origin === window.location.origin && (e.data as { type?: string })?.type === `${PREVIEW_MESSAGE}-ready`) postPreview(); };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [postPreview]);

  const differs = useMemo(() => !!def && !!data && JSON.stringify(def) !== JSON.stringify(data.live.definition), [def, data]);
  const problems = useMemo<Issue[]>(() => (def ? issues(def) : []), [def]);
  const toTranslate = useMemo(() => (def ? untranslated(def) : 0), [def]);

  /* ---------- Adding, removing, moving ---------- */
  const addAt = (type: FieldType | "section", target?: { sectionId: string; index: number }) => {
    if (!def || (!target && stepIdx >= def.steps.length)) return;
    const taken = takenIds(def);
    if (type === "section") {
      const sec = blankSection(taken);
      const after = target?.sectionId ?? (sel ? (sel.kind === "section" ? sel.id : sel.kind === "field" ? locate(def, sel.id)?.sec?.id : undefined) : undefined);
      const si = after ? locate(def, after)?.si ?? stepIdx : stepIdx;
      change(insertSection(def, sec, si, after));
      select({ kind: "section", id: sec.id });
      return;
    }
    const f = blankField(type, taken);
    let next: FormDefinition;
    if (target) next = insertField(def, f, { stepIndex: locate(def, target.sectionId)?.si ?? stepIdx, sectionId: target.sectionId, index: target.index });
    else {
      const l = sel ? locate(def, sel.id) : null;
      if (l?.kind === "field" && l.si === stepIdx) next = insertField(def, f, { stepIndex: stepIdx, sectionId: l.sec.id, afterFieldId: l.field.id });
      else if (l?.kind === "section" && l.si === stepIdx) next = insertField(def, f, { stepIndex: stepIdx, sectionId: l.sec.id });
      else next = insertField(def, f, { stepIndex: stepIdx });
    }
    change(next);
    select({ kind: "field", id: f.id });
    setPaletteOpen(false);
    requestAnimationFrame(() => document.getElementById(`canvas-${f.id}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
  };

  const remove = async (id: string) => {
    if (!def || !data) return;
    const l = locate(def, id);
    if (!l) return;
    if (l.kind === "field") {
      if (l.field.system) return;
      const wasLive = locate(data.live.definition, id);
      if (wasLive && !(await confirm({ title: "Remove this question?", body: <>Applicants will no longer be asked <strong>{l.field.label.en || "this question"}</strong>. Applications already received keep their answer to it.</>, confirm: "Remove question", danger: true }))) return;
      change(removeItem(def, id)); setSel(null);
      toast("info", "Question removed. Undo with Ctrl+Z.");
      return;
    }
    if (l.kind === "section") {
      const locked = l.sec.fields.find((f) => f.system);
      if (locked) { toast("bad", `Move "${locked.label.en}" to another section first: the form needs it.`); return; }
      if (l.sec.fields.length && !(await confirm({ title: "Remove this section?", body: <>The section and its {l.sec.fields.length} question{l.sec.fields.length === 1 ? "" : "s"} will be removed.</>, confirm: "Remove section", danger: true }))) return;
      change(removeItem(def, id)); setSel(null);
      return;
    }
    if (l.step.kind === "review") return;
    const locked = l.step.sections.flatMap((s) => s.fields).find((f) => f.system);
    if (locked) { toast("bad", `Move "${locked.label.en}" to another step first: the form needs it.`); return; }
    if (def.steps.length <= 2) { toast("bad", "The form needs at least one step before the review."); return; }
    if (!(await confirm({ title: "Remove this step?", body: <>The step <strong>{l.step.title.en}</strong> and everything in it will be removed.</>, confirm: "Remove step", danger: true }))) return;
    change(removeItem(def, id)); setSel(null); setStepIdx(Math.max(0, l.si - 1));
  };
  const duplicate = (id: string) => {
    if (!def) return;
    const r = duplicateItem(def, id);
    if (!r.newId) return;
    change(r.def);
    select({ kind: locate(r.def, r.newId)!.kind as "field" | "section", id: r.newId });
  };
  /** Moves a section; past the edge of its step it lands in the next step, and the canvas follows it there. */
  const shiftSection = (id: string, d: number) => {
    if (!def) return;
    const next = moveSection(def, id, d);
    change(next);
    const l = locate(next, id);
    if (l) setStepIdx(l.si);
  };
  const addStep = () => {
    if (!def) return;
    const s = blankStep(takenIds(def));
    const next = insertStep(def, s, stepIdx < def.steps.length - 1 ? stepIdx + 1 : undefined);
    change(next);
    setStepIdx(next.steps.findIndex((x) => x.id === s.id));
    setSel({ kind: "step", id: s.id });
  };

  // Keyboard: undo and redo, and quick moves for the selected item.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === "z" && !typing(e)) { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
      if (mod && e.key.toLowerCase() === "y" && !typing(e)) { e.preventDefault(); redo(); return; }
      if (!def || !sel || typing(e)) return;
      if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
        e.preventDefault();
        const d = e.key === "ArrowUp" ? -1 : 1;
        if (sel.kind === "field") change(nudgeField(def, sel.id, d));
        if (sel.kind === "section") shiftSection(sel.id, d);
      }
      if (mod && e.key.toLowerCase() === "d") { e.preventDefault(); duplicate(sel.id); }
      if (e.key === "Delete" || (e.key === "Backspace" && mod)) { e.preventDefault(); void remove(sel.id); }
      if (e.key === "Escape") setSel(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  /* ---------- Drag and drop ---------- */
  const onDragStartNew = (type: FieldType | "section") => (e: DragEvent) => {
    e.dataTransfer.setData("text/plain", type); e.dataTransfer.effectAllowed = "copy"; setDrag({ kind: "new", type });
  };
  const onDragStartMove = (id: string) => (e: DragEvent) => {
    e.dataTransfer.setData("text/plain", id); e.dataTransfer.effectAllowed = "move"; setDrag({ kind: "move", id });
  };
  const endDrag = () => { setDrag(null); setDrop(null); };
  const canDropIn = (sectionId: string) => {
    if (!def || !drag) return false;
    const target = locate(def, sectionId);
    if (target?.kind !== "section") return false;
    const intoReview = target.step.kind === "review";
    if (drag.kind === "new") return drag.type !== "section" || !intoReview;
    const f = locate(def, drag.id);
    return f?.kind === "field" && !(intoReview && f.field.type === "membershipType");
  };
  const overField = (sectionId: string, index: number) => (e: DragEvent) => {
    if (!canDropIn(sectionId)) return;
    e.preventDefault(); e.stopPropagation();
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const after = e.clientY > r.top + r.height / 2;
    const at = { sectionId, index: index + (after ? 1 : 0) };
    if (drop?.sectionId !== at.sectionId || drop.index !== at.index) setDrop(at);
  };
  const overSection = (sectionId: string, count: number) => (e: DragEvent) => {
    if (!canDropIn(sectionId)) return;
    e.preventDefault();
    if (!drop || drop.sectionId !== sectionId) setDrop({ sectionId, index: count });
  };
  const onDrop = (e: DragEvent) => {
    // Questions sit inside sections and both accept drops: handle it once, where it landed.
    e.preventDefault(); e.stopPropagation();
    if (!def || !drag || !drop) { endDrag(); return; }
    if (drag.kind === "new") addAt(drag.type, drop);
    else { change(moveField(def, drag.id, drop.sectionId, drop.index)); select({ kind: "field", id: drag.id }); }
    endDrag();
  };

  /** Saves the draft at once (instead of after the usual pause), then opens another admin page. */
  const leaveTo = async (to: string) => {
    if (def && data && (save === "pending" || save === "saving")) {
      try { await api("form/draft", { method: "POST", json: { definition: def, baseRevision: data.live.revision } }); }
      catch { toast("bad", "Your latest change could not be saved. Try again in a moment."); return; }
    }
    navigate(to);
  };

  /* ---------- Publish, discard, history ---------- */
  const discard = async () => {
    if (!data) return;
    if (!(await confirm({ title: "Discard your unpublished changes?", body: "The form goes back to the version on the website now. This cannot be undone.", confirm: "Discard changes", danger: true }))) return;
    try { await api("form/draft", { method: "DELETE" }); } catch { /* the draft may not have been saved yet */ }
    setDef(data.live.definition); setPast([]); setFuture([]); setSel(null); setSave("idle"); setSavedAt(null);
    toast("ok", "Changes discarded");
  };

  if (loadError) return <div className="px-6 py-8 lg:px-10"><MembershipTabs /><Notice tone="bad">The form could not be loaded. <button type="button" className="font-semibold underline" onClick={() => void load()}>Try again</button></Notice></div>;
  if (!data || !def) return <div className="grid h-64 place-items-center"><Spinner /></div>;

  const step = def.steps[stepIdx];
  const onPayment = stepIdx >= def.steps.length;
  const answered = data.applicationsByRevision.find((x) => x.revision === data.live.revision)?.n ?? 0;
  const status = differs
    ? <Badge tone="warn" dot>Unpublished changes</Badge>
    : <Badge tone="ok" dot>{data.live.revision ? `Live · version ${data.live.revision}` : "Live · original form"}</Badge>;
  const saveText = save === "saving" ? "Saving…" : save === "pending" ? "Unsaved" : save === "error" ? "Not saved, retrying on next change" : savedAt && differs ? `Draft saved ${fmtRelative(savedAt)}` : "";

  return (
    <div className="flex min-h-screen flex-col lg:h-screen lg:min-h-0">
      {/* Toolbar */}
      <div className="border-b border-line-soft bg-white px-4 pt-5 lg:px-6">
        <MembershipTabs compact />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 py-3">
          <div className="mr-auto flex min-w-0 flex-wrap items-center gap-3">
            <h1 className="text-xl font-extrabold tracking-[-0.03em]">Application form</h1>
            {status}
            {saveText && <span className={`text-xs ${save === "error" ? "font-semibold text-red-deep" : "text-mute"}`} aria-live="polite">{saveText}</span>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div role="group" aria-label="Language you are editing" className="inline-flex rounded-lg border border-line p-0.5">
              {(["en", "pl"] as const).map((l) => (
                <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)}
                  className={`h-8 rounded-md px-3 text-[0.8125rem] font-semibold ${lang === l ? "bg-navy text-white" : "text-slate hover:text-navy"}`}>
                  {l === "en" ? "English" : "Polski"}{l === "pl" && toTranslate > 0 && <span className={`ml-1.5 rounded-full px-1.5 text-[0.6875rem] ${lang === l ? "bg-white/20" : "bg-warn-soft text-warn"}`}>{toTranslate}</span>}
                </button>
              ))}
            </div>
            <Button size="sm" variant="ghost" icon={<Undo2 size={15} />} onClick={undo} disabled={!past.length} aria-label="Undo" title="Undo (Ctrl+Z)" />
            <Button size="sm" variant="ghost" icon={<Redo2 size={15} />} onClick={redo} disabled={!future.length} aria-label="Redo" title="Redo (Ctrl+Shift+Z)" />
            <Button size="sm" variant="ghost" icon={<History size={15} />} onClick={() => setHistoryOpen(true)} aria-label="History" title="History of published versions" />
            <div role="group" aria-label="View" className="inline-flex rounded-lg border border-line p-0.5">
              <button type="button" aria-pressed={view === "edit"} onClick={() => setView("edit")} className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-[0.8125rem] font-semibold ${view === "edit" ? "bg-navy text-white" : "text-slate hover:text-navy"}`}><PencilRuler size={14} />Build</button>
              <button type="button" aria-pressed={view === "preview"} onClick={() => setView("preview")} className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-[0.8125rem] font-semibold ${view === "preview" ? "bg-navy text-white" : "text-slate hover:text-navy"}`}><Eye size={14} />Preview</button>
            </div>
            {differs && <Button size="sm" variant="ghost" icon={<RotateCcw size={15} />} onClick={() => void discard()}>Discard</Button>}
            <Button variant="primary" icon={<Upload size={16} />} disabled={!differs} onClick={() => setPublishOpen(true)}>Publish</Button>
          </div>
        </div>
      </div>

      {/* Step tabs */}
      <div className="scroll-thin flex items-stretch gap-1 overflow-x-auto border-b border-line-soft bg-white px-4 lg:px-6">
        <div role="tablist" aria-label="Steps of the form" className="flex flex-none items-stretch gap-1">
        {def.steps.map((s, i) => (
          <button key={s.id} type="button" role="tab" aria-selected={i === stepIdx} onClick={() => { setStepIdx(i); setSel({ kind: "step", id: s.id }); }}
            className={`group flex flex-none items-center gap-2 border-b-2 px-3 py-3 text-sm font-semibold transition-colors ${i === stepIdx ? "border-red text-navy" : "border-transparent text-slate hover:text-navy"}`}>
            <span className={`grid h-6 w-6 place-items-center rounded-full text-xs tabular-nums ${i === stepIdx ? "bg-red text-white" : "bg-warm text-slate group-hover:text-navy"}`}>{i + 1}</span>
            {pick(s.title, lang) || "Untitled step"}
          </button>
        ))}
        <button type="button" role="tab" aria-selected={onPayment} onClick={() => { setStepIdx(def.steps.length); setSel(null); }}
          className={`group flex flex-none items-center gap-2 border-b-2 px-3 py-3 text-sm font-semibold transition-colors ${onPayment ? "border-red text-navy" : "border-transparent text-slate hover:text-navy"}`}>
          <span className={`grid h-6 w-6 place-items-center rounded-full text-xs tabular-nums ${onPayment ? "bg-red text-white" : "bg-warm text-slate group-hover:text-navy"}`}>{def.steps.length + 1}</span>
          Payment
        </button>
        </div>
        <button type="button" onClick={addStep} className="ml-1 flex flex-none items-center gap-1.5 self-center rounded-lg px-3 py-1.5 text-sm font-semibold text-navy hover:bg-warm"><Plus size={15} />Add step</button>
      </div>

      <div className="flex min-h-0 flex-1">
        {/* Palette */}
        {view === "edit" && !onPayment && (
          <aside className="scroll-thin hidden w-60 flex-none overflow-y-auto border-r border-line-soft bg-white p-4 xl:block" aria-label="Add to the form">
            <Palette onAdd={(t) => addAt(t)} onDragStart={onDragStartNew} onDragEnd={endDrag} disabledSection={step?.kind === "review"} />
          </aside>
        )}

        {/* Canvas or preview */}
        <div role="region" aria-label={view === "preview" ? "Preview" : "Form"} data-canvas className="scroll-thin min-w-0 flex-1 overflow-y-auto bg-canvas" onClick={(e) => { if (e.target === e.currentTarget) setSel(null); }}>
          {view === "preview" ? (
            <div className="flex h-full flex-col p-4 lg:p-6">
              <div className="mb-3 flex flex-wrap items-center gap-3">
                <p className="mr-auto text-sm text-slate">The real Apply page with your unpublished changes, in {lang === "en" ? "English" : "Polish"}. Nothing entered here is sent.</p>
                <div role="group" aria-label="Screen size" className="inline-flex rounded-lg border border-line bg-white p-0.5">
                  <button type="button" aria-pressed={device === "desktop"} onClick={() => setDevice("desktop")} className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-[0.8125rem] font-semibold ${device === "desktop" ? "bg-navy text-white" : "text-slate"}`}><Monitor size={14} />Desktop</button>
                  <button type="button" aria-pressed={device === "mobile"} onClick={() => setDevice("mobile")} className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-[0.8125rem] font-semibold ${device === "mobile" ? "bg-navy text-white" : "text-slate"}`}><Smartphone size={14} />Phone</button>
                </div>
              </div>
              <div className={`mx-auto min-h-[36rem] w-full flex-1 overflow-hidden rounded-xl border border-line bg-white shadow-sm ${device === "mobile" ? "max-w-[390px]" : ""}`}>
                <iframe ref={frame} key={lang} title="Preview of the application form" src={`/${lang}/membership/apply/?formPreview=1`} onLoad={postPreview} className="h-full min-h-[36rem] w-full" />
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl px-4 py-6 lg:px-8 lg:py-8" onDragEnd={endDrag}>
              {onPayment && <PaymentScreen def={def} lang={lang} onEdit={(to) => void leaveTo(to)} applied={data.applicationsByRevision.reduce((n, x) => n + x.n, 0)}
                onFee={(c) => change({ ...def, feeCentavos: c === DEFAULT_FEE_CENTAVOS ? undefined : c }, "fee")} />}
              {/* Add button for screens without the palette */}
              {!onPayment && (
              <div className="relative mb-4 xl:hidden">
                <Button size="sm" variant="navy" icon={<Plus size={15} />} onClick={() => setPaletteOpen((o) => !o)} aria-expanded={paletteOpen}>Add a question</Button>
                {paletteOpen && (
                  <div className="rise absolute left-0 top-10 z-20 w-72 rounded-xl border border-line-soft bg-white p-4 shadow-xl">
                    <Palette onAdd={(t) => addAt(t)} onDragStart={onDragStartNew} onDragEnd={endDrag} disabledSection={step?.kind === "review"} />
                  </div>
                )}
              </div>
              )}
              {step && (
                <>
                  <StepHeader def={def} index={stepIdx} lang={lang} selected={sel?.kind === "step" && sel.id === step.id} onSelect={() => select({ kind: "step", id: step.id })} />
                  {step.kind === "review" && (
                    <div className="mt-4 rounded-xl border border-dashed border-line bg-white/60 px-5 py-4 text-sm text-slate">
                      <p className="font-semibold text-navy">Applicants first see all their answers here to check them.</p>
                      <p className="mt-1">Add the statements they must agree to before sending. The Privacy Policy agreement is required by the system.</p>
                    </div>
                  )}
                  <div className="mt-4 grid gap-4">
                    {step.sections.map((sec) => (
                      <SectionCard key={sec.id} sec={sec} lang={lang} def={def} sel={sel} drop={drop} drag={drag}
                        onSelect={select} onRemove={(id) => void remove(id)} onDuplicate={duplicate} onNudge={(id, d) => change(nudgeField(def, id, d))}
                        onMoveSection={(d) => shiftSection(sec.id, d)}
                        onDragStartMove={onDragStartMove} overField={overField} overSection={overSection} onDrop={onDrop}
                        onAddHere={() => { select({ kind: "section", id: sec.id }); setPaletteOpen(true); }}
                        onQuickAdd={(t) => addAt(t, { sectionId: sec.id, index: sec.fields.length })} />
                    ))}
                  </div>
                  {step.kind !== "review" && (
                    <button type="button" onClick={() => addAt("section", step.sections.length ? { sectionId: step.sections[step.sections.length - 1].id, index: 0 } : undefined)}
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line py-4 text-sm font-semibold text-slate transition-colors hover:border-navy/40 hover:bg-white hover:text-navy">
                      <Layers size={16} />Add a section to this step
                    </button>
                  )}
                  <p className="mt-6 text-center text-xs text-mute">Click anything to edit it. Drag questions to reorder, or select one and press Alt with the up or down arrow.</p>
                </>
              )}
            </div>
          )}
        </div>

        {/* Properties: a side panel on large screens, a sheet over a dimmed page on small ones */}
        {view === "edit" && sel && <div aria-hidden onClick={() => setSel(null)} className="fixed inset-0 z-30 bg-ink/30 lg:hidden" />}
        {view === "edit" && (
          <aside className={`scroll-thin w-[22rem] flex-none overflow-y-auto border-l border-line-soft bg-white ${sel ? "fixed inset-y-0 right-0 z-40 w-[min(22rem,100vw)] shadow-2xl lg:static lg:shadow-none" : "hidden lg:block"}`} aria-label="Settings of the selected item">
            {sel && <div className="flex justify-end p-2 lg:hidden"><button type="button" aria-label="Close settings" onClick={() => setSel(null)} className="grid h-9 w-9 place-items-center rounded-lg text-slate hover:bg-warm"><X size={18} /></button></div>}
            <FormProps def={def} sel={sel} lang={lang} change={change} onRemove={(id) => void remove(id)} onDuplicate={duplicate}
              onMoveStep={(id, d) => { const n = moveStep(def, id, d); change(n); setStepIdx(n.steps.findIndex((s) => s.id === id)); }}
              overview={<Overview def={def} live={data.live} answered={answered} problems={problems} toTranslate={toTranslate} onShow={(id) => { const l = locate(def, id); if (l) select({ kind: l.kind, id }); }} />} />
          </aside>
        )}
      </div>

      <PublishDialog open={publishOpen} onOpenChange={setPublishOpen} def={def} data={data} problems={problems} toTranslate={toTranslate}
        onShow={(id) => { setPublishOpen(false); setView("edit"); const l = locate(def, id); if (l) select({ kind: l.kind, id }); }}
        onPublished={(live) => { setData({ ...data, live, draft: null }); setDef(live.definition); setPast([]); setFuture([]); setSave("idle"); setSavedAt(null); }} />
      <HistoryDialog open={historyOpen} onOpenChange={setHistoryOpen} live={data.live.revision} dirty={differs}
        onRestored={() => { setHistoryOpen(false); void load(); }} />
    </div>
  );
}

/* ---------- Palette ---------- */
function Palette({ onAdd, onDragStart, onDragEnd, disabledSection }: { onAdd: (t: FieldType | "section") => void; onDragStart: (t: FieldType | "section") => (e: DragEvent) => void; onDragEnd: () => void; disabledSection: boolean }) {
  const groups = ["Text", "Choices", "Layout"] as const;
  return (
    <div className="grid gap-5">
      <p className="text-xs text-mute">Click to add after the selected question, or drag into the form.</p>
      {groups.map((g) => (
        <div key={g}>
          <h2 className="mb-2 text-[0.6875rem] font-bold uppercase tracking-[0.08em] text-mute">{g === "Text" ? "Answers in words" : g === "Choices" ? "Choices" : "Layout"}</h2>
          <ul className="grid gap-1">
            {PALETTE.filter((p) => p.group === g).map((p) => {
              const off = p.type === "section" && disabledSection;
              return (
                <li key={p.type}>
                  <button type="button" draggable={!off} disabled={off} onDragStart={onDragStart(p.type)} onDragEnd={onDragEnd} onClick={() => onAdd(p.type)}
                    title={off ? "The review step holds the confirmations only." : p.hint}
                    className="group flex w-full cursor-grab items-center gap-3 rounded-lg border border-transparent px-2.5 py-2 text-left text-sm font-semibold text-ink transition-colors hover:border-line-soft hover:bg-warm active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-45">
                    <span className="grid h-8 w-8 flex-none place-items-center rounded-lg bg-navy/[0.06] text-navy group-hover:bg-navy group-hover:text-white">{ICON[p.type]}</span>
                    <span className="min-w-0"><span className="block leading-tight">{p.label}</span><span className="block text-xs font-normal text-mute">{p.hint}</span></span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

/* ---------- Canvas pieces ---------- */
function StepHeader({ def, index, lang, selected, onSelect }: { def: FormDefinition; index: number; lang: Lang; selected: boolean; onSelect: () => void }) {
  const s = def.steps[index];
  return (
    <button type="button" onClick={onSelect} className={`block w-full rounded-xl border-2 bg-white px-6 py-5 text-left transition-colors ${selected ? "border-navy" : "border-transparent hover:border-line"}`}>
      <span className="text-xs font-semibold uppercase tracking-[0.08em] text-mute">Step {index + 1} of {def.steps.length + 1}</span>
      <span className="mt-1 block font-display text-2xl font-extrabold tracking-[-0.03em] text-navy">{pick(s.title, lang) || <span className="text-mute">Untitled step</span>}{missingPl(s.title, lang) && <Untranslated />}</span>
      {pick(s.intro, lang) ? <span className="mt-1.5 block whitespace-pre-line text-sm text-slate">{pick(s.intro, lang)}</span> : <span className="mt-1.5 block text-sm text-mute">Add an introduction (optional)</span>}
    </button>
  );
}

type CardProps = {
  sec: Section; lang: Lang; def: FormDefinition; sel: Selection; drop: { sectionId: string; index: number } | null;
  drag: { kind: "new"; type: FieldType | "section" } | { kind: "move"; id: string } | null;
  onSelect: (s: Selection) => void; onRemove: (id: string) => void; onDuplicate: (id: string) => void; onNudge: (id: string, d: number) => void; onMoveSection: (d: number) => void;
  onDragStartMove: (id: string) => (e: DragEvent) => void; overField: (sectionId: string, i: number) => (e: DragEvent) => void; overSection: (sectionId: string, n: number) => (e: DragEvent) => void;
  onDrop: (e: DragEvent) => void; onAddHere: () => void; onQuickAdd: (t: FieldType) => void;
};
function SectionCard(p: CardProps) {
  const { sec, lang, sel, drop } = p;
  const selected = sel?.kind === "section" && sel.id === sec.id;
  const types = typeOptions(p.def);
  const limited = sec.showFor?.length ? types.filter((t) => sec.showFor!.includes(t.id)).map((t) => t.label.en) : [];
  const title = pick(sec.title, lang);
  return (
    <section
      onDragOver={p.overSection(sec.id, sec.fields.length)} onDrop={p.onDrop}
      className={`rounded-xl border-2 bg-white transition-colors ${selected ? "border-navy" : "border-transparent"} ${p.drag && drop?.sectionId === sec.id ? "ring-2 ring-info/30" : ""}`}>
      <div className="group flex items-start gap-3 rounded-t-xl px-5 pt-4">
        <button type="button" onClick={() => p.onSelect({ kind: "section", id: sec.id })} className="min-w-0 flex-1 text-left">
          <span className="flex flex-wrap items-center gap-2">
            {title
              ? <span className="font-display text-lg font-extrabold tracking-[-0.02em] text-navy">{title}</span>
              : <span className="text-xs font-semibold uppercase tracking-[0.08em] text-mute">Section</span>}
            {missingPl(sec.title, lang) && <Untranslated />}
            {sec.toggle && <Badge tone="info">Optional, opened by a tick box</Badge>}
            {limited.length > 0 && <Badge tone="neutral">Only for {limited.join(", ")}</Badge>}
          </span>
          {pick(sec.description, lang) && <span className="mt-1 block whitespace-pre-line text-sm text-slate">{pick(sec.description, lang)}</span>}
        </button>
        <span className={`flex flex-none items-center gap-0.5 transition-opacity ${selected ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus-within:opacity-100"}`}>
          <IconBtn label="Move section up" onClick={() => p.onMoveSection(-1)}><ArrowUp size={15} /></IconBtn>
          <IconBtn label="Move section down" onClick={() => p.onMoveSection(1)}><ArrowDown size={15} /></IconBtn>
          <IconBtn label="Duplicate section" onClick={() => p.onDuplicate(sec.id)}><Copy size={15} /></IconBtn>
          <IconBtn label="Remove section" onClick={() => p.onRemove(sec.id)} danger><Trash2 size={15} /></IconBtn>
        </span>
      </div>
      {sec.toggle && <p className="mx-5 mt-2 flex items-center gap-2 text-sm text-slate"><CheckSquare size={15} className="text-mute" />{pick(sec.toggle, lang)}</p>}
      <div className="grid grid-cols-2 gap-2 p-3">
        {sec.fields.map((f, i) => (
          <FieldCard key={f.id} f={f} i={i} {...p} />
        ))}
        {sec.fields.length === 0 && (
          <div className={`col-span-2 rounded-lg border-2 border-dashed px-4 py-8 text-center text-sm ${p.drag ? "border-info/50 bg-info-soft text-info" : "border-line text-mute"}`}>
            {p.drag ? "Drop here" : "This section is empty. Add a question from the list, or drag one here."}
          </div>
        )}
        {drop?.sectionId === sec.id && drop.index === sec.fields.length && sec.fields.length > 0 && <div className="col-span-2 h-1 rounded-full bg-red" aria-hidden />}
      </div>
      <div className="flex flex-wrap gap-1 border-t border-line-soft px-4 py-2">
        <button type="button" onClick={() => p.onQuickAdd("text")} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[0.8125rem] font-semibold text-navy hover:bg-warm"><Plus size={14} />Question</button>
        <button type="button" onClick={() => p.onQuickAdd("radio")} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[0.8125rem] font-semibold text-slate hover:bg-warm hover:text-navy"><CircleDot size={14} />Choice</button>
        <button type="button" onClick={() => p.onQuickAdd("consent")} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[0.8125rem] font-semibold text-slate hover:bg-warm hover:text-navy"><SquareCheck size={14} />Agreement</button>
        <button type="button" onClick={p.onAddHere} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[0.8125rem] font-semibold text-slate hover:bg-warm hover:text-navy xl:hidden">More…</button>
      </div>
    </section>
  );
}

function FieldCard(p: CardProps & { f: Field; i: number }) {
  const { f, i, sec, lang, sel, drop, def } = p;
  const selected = sel?.kind === "field" && sel.id === f.id;
  const types = typeOptions(def);
  const half = f.width === "half" && f.type !== "consent" && f.type !== "content" && f.type !== "membershipType";
  const before = drop?.sectionId === sec.id && drop.index === i;
  const limited = f.showFor?.length ? types.filter((t) => f.showFor!.includes(t.id)).map((t) => t.label.en) : [];
  const optFor = f.required && f.optionalFor?.length ? types.filter((t) => f.optionalFor!.includes(t.id)).map((t) => t.label.en) : [];
  const dragging = p.drag?.kind === "move" && p.drag.id === f.id;
  return (
    <div id={`canvas-${f.id}`} className={`relative ${half ? "col-span-2 sm:col-span-1" : "col-span-2"}`} onDragOver={p.overField(sec.id, i)} onDrop={p.onDrop}>
      {before && <div className="absolute -top-1.5 left-0 right-0 h-1 rounded-full bg-red" aria-hidden />}
      <div
        onClick={() => p.onSelect({ kind: "field", id: f.id })}
        className={`group relative h-full cursor-pointer rounded-lg border px-4 py-3.5 transition-[border-color,background-color,opacity] ${selected ? "border-navy bg-navy/[0.03] shadow-[inset_3px_0_0_var(--color-red)]" : "border-transparent hover:border-line hover:bg-warm/60"} ${dragging ? "opacity-40" : ""}`}>
        <div className="flex items-start gap-2">
          <span draggable onDragStart={p.onDragStartMove(f.id)} onClick={(e) => e.stopPropagation()} title="Drag to move"
            className="-ml-2 mt-0.5 cursor-grab rounded p-0.5 text-mute opacity-0 transition-opacity hover:bg-line-soft hover:text-navy active:cursor-grabbing group-hover:opacity-100" aria-hidden>
            <GripVertical size={16} />
          </span>
          <div className="min-w-0 flex-1">
            <button type="button" aria-pressed={selected} onClick={(e) => { e.stopPropagation(); p.onSelect({ kind: "field", id: f.id }); }}
              className={`block w-full rounded text-left text-[0.9375rem] leading-snug text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy ${f.type === "content" ? "font-normal" : "font-semibold"}`}>
              {f.type === "content" ? <span className="whitespace-pre-line">{pick(f.label, lang)}</span> : (pick(f.label, lang) || <span className="text-mute">Untitled question</span>)}
              {f.required && f.type !== "membershipType" && <span className="ml-1 text-red">*<span className="sr-only"> required</span></span>}
              {missingPl(f.label, lang) && <Untranslated />}
              <span className="sr-only">, {TYPE_NAME[f.type]}</span>
            </button>
            {pick(f.help, lang) && <p className="mt-0.5 text-[0.8125rem] text-slate">{pick(f.help, lang)}</p>}
            <Mock f={f} lang={lang} />
            {(limited.length > 0 || optFor.length > 0 || f.system) && (
              <p className="mt-2 flex flex-wrap gap-1.5">
                {f.system && <Badge tone="neutral"><Lock size={11} />Needed by the system</Badge>}
                {limited.length > 0 && <Badge tone="info">Only for {limited.join(", ")}</Badge>}
                {optFor.length > 0 && <Badge tone="neutral">Optional for {optFor.join(", ")}</Badge>}
              </p>
            )}
          </div>
        </div>
        <span className={`absolute -top-4 right-3 z-10 flex items-center gap-0.5 rounded-lg border border-line-soft bg-white p-0.5 shadow-md transition-opacity ${selected ? "opacity-100" : "pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100"}`} onClick={(e) => e.stopPropagation()}>
          <IconBtn label="Move up" onClick={() => p.onNudge(f.id, -1)}><ArrowUp size={14} /></IconBtn>
          <IconBtn label="Move down" onClick={() => p.onNudge(f.id, 1)}><ArrowDown size={14} /></IconBtn>
          {f.type !== "membershipType" && <IconBtn label="Duplicate" onClick={() => p.onDuplicate(f.id)}><Copy size={14} /></IconBtn>}
          {!f.system && <IconBtn label="Remove" onClick={() => p.onRemove(f.id)} danger><Trash2 size={14} /></IconBtn>}
        </span>
      </div>
    </div>
  );
}

/** A small, faithful picture of the answer box, so the canvas reads like the form. */
function Mock({ f, lang }: { f: Field; lang: Lang }) {
  const box = "mt-2 flex items-center justify-between rounded-md border border-line bg-white px-3 text-[0.8125rem] text-mute";
  const ph = pick(f.placeholder, lang);
  switch (f.type) {
    case "content": return null;
    case "textarea": return <div className={`${box} h-16 items-start py-2`}>{ph}</div>;
    case "select": return <div className={`${box} h-9`}>{ph || "Choose an answer"}<ChevronDown size={14} /></div>;
    case "date": return <div className={`${box} h-9`}>dd / mm / yyyy<Calendar size={14} /></div>;
    case "consent": return <div className="mt-1 flex items-center gap-2 text-[0.8125rem] text-mute"><span className="h-4 w-4 rounded border border-[#7A8899]" />Tick box{f.privacyLink && " · ends with a link to the Privacy Policy"}</div>;
    case "radio": case "checkboxes":
      return (
        <ul className="mt-2 grid gap-1.5">
          {(f.options ?? []).slice(0, 6).map((o) => (
            <li key={o.id} className="flex items-center gap-2 text-[0.8125rem] text-ink">
              <span className={`h-4 w-4 flex-none border border-[#7A8899] ${f.type === "radio" ? "rounded-full" : "rounded"}`} />{pick(o.label, lang) || <span className="text-mute">Empty choice</span>}
            </li>
          ))}
          {(f.options?.length ?? 0) > 6 && <li className="text-xs text-mute">and {(f.options?.length ?? 0) - 6} more</li>}
        </ul>
      );
    case "membershipType":
      return (
        <div className="mt-2 grid grid-cols-[repeat(auto-fit,minmax(10.5rem,1fr))] gap-2">
          {(f.options ?? []).map((o) => (
            <div key={o.id} className="rounded-md border border-line px-3 py-2.5">
              <p className="text-[0.8125rem] font-bold text-navy">{pick(o.label, lang)}</p>
              {pick(o.description, lang) && <p className="mt-0.5 text-xs text-slate">{pick(o.description, lang)}</p>}
            </div>
          ))}
        </div>
      );
    default: return <div className={`${box} h-9`}>{ph}</div>;
  }
}

function Untranslated() {
  return <span className="ml-2 inline-flex translate-y-[-1px] rounded-full bg-warn-soft px-1.5 py-0.5 align-middle text-[0.625rem] font-bold uppercase tracking-wide text-warn">Not translated</span>;
}
function IconBtn({ label, onClick, children, danger }: { label: string; onClick: () => void; children: ReactNode; danger?: boolean }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={(e) => { e.stopPropagation(); onClick(); }}
      className={`grid h-7 w-7 place-items-center rounded-md text-slate transition-colors ${danger ? "hover:bg-bad-soft hover:text-red-deep" : "hover:bg-warm hover:text-navy"}`}>{children}</button>
  );
}

/* ---------- Overview (nothing selected) ---------- */
function Overview({ def, live, answered, problems, toTranslate, onShow }: { def: FormDefinition; live: Live; answered: number; problems: Issue[]; toTranslate: number; onShow: (id: string) => void }) {
  const questions = def.steps.flatMap((s) => s.sections.flatMap((x) => x.fields)).filter((f) => f.type !== "content");
  return (
    <div className="grid gap-6 p-5">
      <div>
        <h2 className="text-base">The application form</h2>
        <p className="mt-1 text-sm text-slate">Select a question, section or step to change it. Changes save as a draft automatically; applicants keep seeing the published form until you press Publish.</p>
      </div>
      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-lg bg-warm px-3 py-2.5"><dt className="text-xs text-mute">Steps</dt><dd className="text-lg font-bold text-navy">{def.steps.length}</dd></div>
        <div className="rounded-lg bg-warm px-3 py-2.5"><dt className="text-xs text-mute">Questions</dt><dd className="text-lg font-bold text-navy">{questions.length}</dd></div>
        <div className="rounded-lg bg-warm px-3 py-2.5"><dt className="text-xs text-mute">Required</dt><dd className="text-lg font-bold text-navy">{questions.filter((f) => f.required).length}</dd></div>
        <div className="rounded-lg bg-warm px-3 py-2.5"><dt className="text-xs text-mute">Not in Polish</dt><dd className={`text-lg font-bold ${toTranslate ? "text-warn" : "text-navy"}`}>{toTranslate}</dd></div>
      </dl>
      {problems.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm">To fix before publishing</h3>
          <ul className="grid gap-1.5">
            {problems.map((x, k) => <li key={k}><button type="button" onClick={() => onShow(x.id)} className="w-full rounded-lg bg-bad-soft px-3 py-2 text-left text-[0.8125rem] text-red-deep hover:underline">{x.text}</button></li>)}
          </ul>
        </div>
      )}
      <div className="rounded-lg border border-line-soft px-4 py-3 text-[0.8125rem] text-slate">
        <p><span className="font-semibold text-navy">On the website now:</span> {live.revision ? `version ${live.revision}, published ${fmtDate(live.publishedAt, true)}${live.publishedBy ? ` by ${live.publishedBy}` : ""}` : "the original form"}.</p>
        <p className="mt-1">{answered} application{answered === 1 ? "" : "s"} received with this version.</p>
      </div>
      <div className="text-[0.8125rem] text-slate">
        <h3 className="mb-1.5 text-sm">Shortcuts</h3>
        <ul className="grid gap-1">
          <li><kbd className="rounded border border-line bg-warm px-1">Ctrl</kbd> + <kbd className="rounded border border-line bg-warm px-1">Z</kbd> undo, add <kbd className="rounded border border-line bg-warm px-1">Shift</kbd> to redo</li>
          <li><kbd className="rounded border border-line bg-warm px-1">Alt</kbd> + arrows move the selected item</li>
          <li><kbd className="rounded border border-line bg-warm px-1">Ctrl</kbd> + <kbd className="rounded border border-line bg-warm px-1">D</kbd> duplicate, <kbd className="rounded border border-line bg-warm px-1">Delete</kbd> remove</li>
        </ul>
      </div>
      <p className="text-xs text-mute">Need the old answers? <Link to="/membership" className="font-semibold text-navy">Applications</Link> always show the questions as they were asked.</p>
    </div>
  );
}

/* ---------- Publish ---------- */
function PublishDialog({ open, onOpenChange, def, data, problems, toTranslate, onShow, onPublished }:
  { open: boolean; onOpenChange: (o: boolean) => void; def: FormDefinition; data: Loaded; problems: Issue[]; toTranslate: number; onShow: (id: string) => void; onPublished: (l: Live) => void }) {
  const toast = useToast();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const c = useMemo(() => changes(data.live.definition, def), [data.live.definition, def]);
  useEffect(() => { if (open) setNote(""); }, [open]);
  const publish = async () => {
    setBusy(true);
    try {
      const auto = [c.added.length && `${c.added.length} added`, c.removed.length && `${c.removed.length} removed`, c.edited.length && `${c.edited.length} changed`].filter(Boolean).join(", ");
      const feeNote = c.fee ? `Fee ${php(c.fee.to)}` : "";
      const r = await api<{ revision: number; definition: FormDefinition; publishedAt: string }>("form/publish", { method: "POST", json: { definition: def, baseRevision: data.live.revision, summary: note.trim() || [auto && `Questions ${auto}`, feeNote].filter(Boolean).join("; ") || "Updated the form" } });
      onPublished({ revision: r.revision, definition: r.definition, publishedAt: r.publishedAt, publishedBy: null });
      onOpenChange(false);
      toast("ok", "Published. The application form on the website now uses these questions.");
    } catch (e) {
      const code = e instanceof ApiError ? e.code : "";
      toast("bad", code === "conflict" ? "Someone published the form in the meantime. Reload the page to continue." : code === "invalidForm" ? `The form could not be published (${String((e as ApiError).detail)}).` : "Not published. Please try again.");
    } finally { setBusy(false); }
  };
  const names = (list: Field[]) => list.slice(0, 6).map((f) => f.label.en || "Untitled").join("; ") + (list.length > 6 ? `; and ${list.length - 6} more` : "");
  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Publish the application form" description="Applicants will see these questions straight away. Applications already received are not changed."
      footer={<><Button onClick={() => onOpenChange(false)}>Cancel</Button><Button variant="primary" icon={<Upload size={16} />} busy={busy} disabled={problems.length > 0} onClick={() => void publish()}>Publish to the website</Button></>}>
      <div className="grid gap-4 text-sm">
        {problems.length > 0 ? (
          <Notice tone="bad">
            <p className="font-semibold">Fix these first:</p>
            <ul className="mt-1.5 grid gap-1">{problems.map((x, k) => <li key={k}><button type="button" className="text-left underline" onClick={() => onShow(x.id)}>{x.text}</button></li>)}</ul>
          </Notice>
        ) : (
          <ul className="grid gap-2">
            {c.added.length > 0 && <li><span className="font-semibold text-ok">Added:</span> {names(c.added)}</li>}
            {c.edited.length > 0 && <li><span className="font-semibold text-navy">Changed:</span> {names(c.edited)}</li>}
            {c.removed.length > 0 && <li><span className="font-semibold text-red-deep">Removed:</span> {names(c.removed)}. Old applications keep these answers.</li>}
            {c.fee && <li><span className="font-semibold text-navy">Membership fee:</span> {php(c.fee.from)} becomes {php(c.fee.to)} for new applications. Applications already received keep their fee.</li>}
            {c.structure && !c.added.length && !c.removed.length && !c.edited.length && <li>Steps or sections were changed.</li>}
          </ul>
        )}
        {toTranslate > 0 && <Notice tone="warn">{toTranslate} text{toTranslate === 1 ? " has" : "s have"} no Polish version yet. Polish visitors see the English text for {toTranslate === 1 ? "it" : "them"}.</Notice>}
        <label className="grid gap-1.5 text-[0.8125rem] font-semibold text-navy">Note for the history (optional)
          <input className="input" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder="For example: added a question about company size" />
        </label>
      </div>
    </Modal>
  );
}

/* ---------- History ---------- */
function HistoryDialog({ open, onOpenChange, live, dirty, onRestored }: { open: boolean; onOpenChange: (o: boolean) => void; live: number; dirty: boolean; onRestored: () => void }) {
  const toast = useToast();
  const confirm = useConfirm();
  const [list, setList] = useState<Version[] | null>(null);
  useEffect(() => { if (open) { setList(null); void api<{ versions: Version[] }>("form/history").then((r) => setList(r.versions)).catch(() => setList([])); } }, [open]);
  const restore = async (v: number) => {
    const ok = await confirm({ title: v ? `Restore version ${v}?` : "Restore the original form?", body: <>It is published straight away as a new version.{dirty && " Your unpublished changes are discarded."} Applications already received are not changed.</>, confirm: "Restore and publish" });
    if (!ok) return;
    try { await api("form/restore", { method: "POST", json: { version: v } }); toast("ok", "Restored and published"); onRestored(); }
    catch { toast("bad", "Not restored. Please try again."); }
  };
  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Form history" description="Every published version is kept. Restoring one publishes it again as a new version." wide>
      {!list ? <Spinner /> : (
        <ol className="divide-y divide-line-soft">
          {list.map((v) => (
            <li key={v.version} className="flex flex-wrap items-center gap-3 py-3">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-warm text-sm font-bold text-navy">{v.version}</span>
              <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-ink">{v.summary || "Published"}</span><span className="block text-xs text-mute">{fmtDate(v.published_at, true)}{v.published_by ? ` · ${v.published_by}` : ""}</span></span>
              {v.version === live ? <Badge tone="ok" dot>On the website</Badge> : <Button size="sm" icon={<RotateCcw size={14} />} onClick={() => void restore(v.version)}>Restore</Button>}
            </li>
          ))}
          <li className="flex flex-wrap items-center gap-3 py-3">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-warm text-navy"><Lock size={14} /></span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-ink">Original form</span><span className="block text-xs text-mute">The questions from PCCP's Google Form, as built into the website</span></span>
            {live === 0 ? <Badge tone="ok" dot>On the website</Badge> : <Button size="sm" icon={<RotateCcw size={14} />} onClick={() => void restore(0)}>Restore</Button>}
          </li>
        </ol>
      )}
    </Modal>
  );
}

/* ---------- Payment screen (after the form) ---------- */
function PaymentScreen({ def, lang, onEdit, onFee, applied }: { def: FormDefinition; lang: Lang; onEdit: (to: string) => void; onFee: (centavos: number) => void; applied: number }) {
  const types = typeOptions(def).map((t) => pick(t.label, lang)).join(", ");
  const row = (label: string, value: string) => (
    <div className="flex items-baseline justify-between gap-4 border-b border-line-soft py-2.5 text-sm last:border-0"><span className="text-slate">{label}</span><span className="font-semibold text-ink">{value}</span></div>
  );
  return (
    <div className="grid gap-4">
      <div className="rounded-xl bg-white px-6 py-5">
        <span className="text-xs font-semibold uppercase tracking-[0.08em] text-mute">Step {def.steps.length + 1} of {def.steps.length + 1}, after the form is sent</span>
        <h2 className="mt-1 font-display text-2xl font-extrabold tracking-[-0.03em] text-navy">Payment</h2>
        <p className="mt-1.5 text-sm text-slate">Applicants see this once their application is saved. It shows their reference, the fee and PCCP's bank details, gives them a personal link to pay later, and lets them report their transfer, which marks the application "Payment reported" in Applications.</p>
      </div>

      <FeeEditor value={feeOf(def)} onChange={onFee} applied={applied} />

      <div className="grid gap-4 md:grid-cols-2">
        <button type="button" onClick={() => onEdit("/website/apply?tab=content")} className="group rounded-xl border-2 border-transparent bg-white p-5 text-left transition-colors hover:border-navy">
          <span className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-navy text-white"><Landmark size={18} /></span>
            <span className="min-w-0 flex-1"><span className="block font-bold text-navy">Bank details</span><span className="block text-xs text-slate">Account name, number, bank, SWIFT and branch</span></span>
            <ExternalLink size={16} className="text-mute group-hover:text-navy" />
          </span>
          <span className="mt-4 inline-flex text-sm font-semibold text-red">Edit in Website, Apply and payment</span>
        </button>
        <button type="button" onClick={() => onEdit("/website/apply?tab=text&find=form.pay")} className="group rounded-xl border-2 border-transparent bg-white p-5 text-left transition-colors hover:border-navy">
          <span className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-navy text-white"><PencilRuler size={18} /></span>
            <span className="min-w-0 flex-1"><span className="block font-bold text-navy">Wording of the screen</span><span className="block text-xs text-slate">Headings, the pay-later text and buttons, in English and Polish</span></span>
            <ExternalLink size={16} className="text-mute group-hover:text-navy" />
          </span>
          <span className="mt-4 inline-flex text-sm font-semibold text-red">Edit in Website, Apply and payment</span>
        </button>
      </div>

      <div className="rounded-xl bg-white p-6">
        <h3 className="mb-2 text-sm">What the applicant sees</h3>
        {row("Reference", "PCCP-1A2B3C4D (example)")}
        {row("Membership fee", php(feeOf(def)))}
        {row("Membership types", types)}
        {row("Payment method", "Bank transfer")}
        <p className="mt-4 flex gap-2 rounded-lg bg-warm px-3 py-2.5 text-xs text-slate"><Banknote size={15} className="flex-none text-mute" />
          The screen's layout stays the same so payment links and payment reports keep working.</p>
      </div>
    </div>
  );
}

const php = (c: number) => `PHP ${(c / 100).toLocaleString("en-PH", { maximumFractionDigits: 0 })}`;

/** The membership fee for every type, in whole pesos. Published with the form; each application keeps the fee it was charged. */
function FeeEditor({ value, onChange, applied }: { value: number; onChange: (centavos: number) => void; applied: number }) {
  const fmt = (c: number) => (c / 100).toLocaleString("en-PH", { maximumFractionDigits: 0 });
  const [textValue, setTextValue] = useState(fmt(value));
  const [focused, setFocused] = useState(false);
  // Follow outside changes (undo, "Back to", restore) but never rewrite what is being typed.
  useEffect(() => { if (!focused) setTextValue(fmt(value)); }, [value, focused]);
  const pesos = Number(textValue.replace(/[,\s]/g, ""));
  const bad = !textValue.trim() || !Number.isInteger(pesos) || pesos * 100 < FEE_LIMITS.min || pesos * 100 > FEE_LIMITS.max;
  return (
    <div className="rounded-xl bg-white p-6">
      <div className="flex flex-wrap items-end gap-4">
        <label className="grid gap-1.5" htmlFor="fee-amount">
          <span className="text-sm font-bold text-navy">Membership fee</span>
          <span className="text-xs text-slate">One fee for every membership type, in Philippine pesos.</span>
          <span className={`mt-1 flex w-fit items-center rounded-lg border focus-within:ring-[3px] ${bad ? "border-red focus-within:ring-red/15" : "border-line focus-within:border-navy focus-within:ring-navy/15"}`}>
            <span className="pl-3 text-sm font-semibold text-slate">PHP</span>
            <input id="fee-amount" inputMode="numeric" onFocus={() => setFocused(true)} onBlur={() => { setFocused(false); if (!bad) setTextValue(fmt(pesos * 100)); }}
              className="h-11 w-36 rounded-lg bg-transparent px-2 text-lg font-bold tabular-nums text-ink outline-none focus-visible:outline-none"
              value={textValue} aria-invalid={bad || undefined} aria-describedby="fee-help"
              onChange={(e) => {
                const v = e.target.value.replace(/[^\d,\s]/g, "");
                setTextValue(v);
                const n = Number(v.replace(/[,\s]/g, ""));
                if (v.trim() && Number.isInteger(n) && n * 100 >= FEE_LIMITS.min && n * 100 <= FEE_LIMITS.max) onChange(n * 100);
              }} />
          </span>
        </label>
        {value !== DEFAULT_FEE_CENTAVOS && <Button size="sm" variant="ghost" icon={<RotateCcw size={14} />} onClick={() => onChange(DEFAULT_FEE_CENTAVOS)}>Back to {php(DEFAULT_FEE_CENTAVOS)}</Button>}
      </div>
      <p id="fee-help" className={`mt-2 text-xs ${bad ? "font-semibold text-red-deep" : "text-mute"}`}>
        {bad ? `Enter a whole amount from ${php(FEE_LIMITS.min)} to ${php(FEE_LIMITS.max)}.` : "Applies to new applications once you publish. It also updates the fee shown on the Membership and Apply pages."}
      </p>
      {applied > 0 && <p className="mt-3 rounded-lg bg-info-soft px-3 py-2.5 text-xs text-info">The {applied} application{applied === 1 ? "" : "s"} already received keep the fee they were asked to pay.</p>}
    </div>
  );
}
