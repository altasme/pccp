import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ArrowLeft, ArrowRight, Check, ChevronDown, Copy, Eye, FileText, Link2, Loader2, Mail, Printer, RotateCcw, Upload, X } from "lucide-react";
import {
  API_PATH, HONEYPOT, PAYMENT_API_PATH, PAYMENT_FIELDS, RECEIPT, STATUS_API_PATH,
  checkReceiptFile, normalizePayment, parsePayFragment, payLink, validatePayment,
  type PaymentErrors, type PaymentField, type ReceiptError,
} from "../../lib/membership-form";
import {
  TOGGLE_PREFIX, answerText, chosenType, feeOf, fieldRequired, fieldShown, helpOf, isInput, labelOf, maxOf, normalizeAnswers,
  sanitizeForm, sectionShown, stepOfField, systemField, text as locText, titleOf, validateAnswers,
  type Answers, type Field, type FormDefinition, type FormErrorCode, type FormErrors, type Section,
} from "../../lib/form-schema";
import { currentForm, setFormPreview } from "../../content/runtime";
import { PAYMENT } from "../../content/site";
import { formatMoney } from "../../lib/format";
import { track } from "../../lib/analytics";
import { LLink, useLocale } from "../../lib/locale-context";

type Values = Answers;
type PayState = "awaiting" | "reported" | "confirmed" | "refunded";
/** feeCentavos: the fee stored with the application, so a later fee change never alters what this applicant owes. */
type Result = { id: string; reference: string; token: string; email: string; paymentStatus?: PayState; feeCentavos?: number };
type Status = { kind: "idle" | "sending" } | { kind: "error"; code: string };

const DRAFT_KEY = "pccp-membership-draft";
const RESULT_KEY = "pccp-membership-result";
/** The admin's form builder shows this page in a frame and sends it the form being edited (see the builder). */
export const PREVIEW_MESSAGE = "pccp-form-preview";

const INPUT =
  "block w-full rounded-[6px] border border-[#7A8899] bg-white px-4 py-3 text-base text-ink placeholder:text-slate/70 transition-[border-color,box-shadow] duration-200 hover:border-navy focus:border-navy focus:outline-none focus:ring-[3px] focus:ring-navy/20 aria-[invalid=true]:border-red aria-[invalid=true]:ring-red/15";
const H2 = "font-display text-[clamp(1.7rem,2.8vw,2.35rem)] font-extrabold leading-[1.08] tracking-[-0.03em] text-navy outline-none";
const LEGEND = "font-display text-lg font-extrabold tracking-[-0.01em] text-navy";
const BOX = "mt-0.5 h-6 w-6 flex-none cursor-pointer accent-[var(--color-navy)]";

/** The submitted application is kept on this device (localStorage) so the applicant can come back and pay later;
 *  the personal payment link (payLink) reopens it on any device. The unsent draft stays in the tab only. */
const device = {
  get<T>(k: string): T | null { try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : null; } catch { return null; } },
  set(k: string, v: unknown) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage may be blocked */ } },
  del(k: string) { try { localStorage.removeItem(k); } catch { /* ignore */ } },
};
async function fetchStatus(id: string, token: string): Promise<{ ok: true; reference: string; paymentStatus: PayState; email: string; feeCentavos?: number } | { ok: false; error: string }> {
  try {
    const res = await fetch(STATUS_API_PATH, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, token }) });
    const body = (await res.json().catch(() => ({}))) as { ok?: boolean; reference?: string; paymentStatus?: PayState; email?: string; feeCentavos?: number; error?: string };
    if (res.ok && body.ok && body.reference) return { ok: true, reference: body.reference, paymentStatus: body.paymentStatus ?? "awaiting", email: body.email ?? "", feeCentavos: typeof body.feeCentavos === "number" ? body.feeCentavos : undefined };
    return { ok: false, error: body.error === "forbidden" ? "payLink" : "unavailable" };
  } catch { return { ok: false, error: "network" }; }
}

const session = {
  get<T>(k: string): T | null { try { const v = sessionStorage.getItem(k); return v ? (JSON.parse(v) as T) : null; } catch { return null; } },
  set(k: string, v: unknown) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* storage may be blocked */ } },
  del(k: string) { try { sessionStorage.removeItem(k); } catch { /* ignore */ } },
};

/** Is this page the form builder's preview frame? Only then does it accept a form sent by its parent (same origin). */
const inPreviewFrame = () => {
  try { return window.parent !== window && new URLSearchParams(window.location.search).has("formPreview"); } catch { return false; }
};

/** The membership application, built from the form PCCP publishes in the admin (src/lib/form-schema.ts), then a
 *  payment screen. Rendered in full on the server, where it works without JavaScript as one long form that posts to
 *  the Worker; once hydrated it becomes the step-by-step form. */
export function MembershipForm({ emailHref, email }: { emailHref?: string | null; email?: string | null }) {
  const { t } = useTranslation("membership");
  const locale = useLocale();
  const live = currentForm();
  const [def, setDef] = useState<FormDefinition>(live.definition);
  const [preview, setPreview] = useState(false);
  const [enhanced, setEnhanced] = useState(false);
  const [step, setStep] = useState(0);
  const [reached, setReached] = useState(0);
  const [values, setValues] = useState<Values>({});
  const [errors, setErrors] = useState<FormErrors>({});
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [result, setResult] = useState<Result | null>(null);
  const [opening, setOpening] = useState(false);
  const [startedAt, setStartedAt] = useState("");
  const top = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);

  const LAST = def.steps.length - 1;
  const type = chosenType(def, values);
  const fee = formatMoney(feeOf(def), PAYMENT.currency, locale);
  // On the payment screen: the fee this applicant was charged when they applied.
  const owed = result?.feeCentavos ? formatMoney(result.feeCentavos, PAYMENT.currency, locale) : fee;

  useEffect(() => {
    setEnhanced(true);
    setStartedAt(String(Date.now()));
    if (inPreviewFrame()) {
      // Builder preview: nothing is saved or sent; the parent sends the form as it is edited.
      setPreview(true);
      const onMessage = (e: MessageEvent) => {
        if (e.origin !== window.location.origin || e.source !== window.parent) return;
        const m = e.data as { type?: string; definition?: unknown; step?: number };
        if (m?.type !== PREVIEW_MESSAGE) return;
        const d = sanitizeForm(m.definition);
        if (typeof d === "string") return;
        setFormPreview(d);
        setDef(d);
        if (typeof m.step === "number" && m.step >= 0 && m.step < d.steps.length) { setStep(m.step); setReached(d.steps.length - 1); setErrors({}); }
        else setStep((s) => Math.min(s, d.steps.length - 1));
      };
      window.addEventListener("message", onMessage);
      window.parent.postMessage({ type: `${PREVIEW_MESSAGE}-ready` }, window.location.origin);
      requestAnimationFrame(() => top.current?.scrollIntoView({ block: "start" }));
      return () => { window.removeEventListener("message", onMessage); setFormPreview(null); };
    }
    // Pay later: a personal payment link reopens the saved application on any device.
    const link = parsePayFragment(window.location.hash);
    if (link) {
      history.replaceState(null, "", window.location.pathname + window.location.search);
      setOpening(true);
      void fetchStatus(link.id, link.token).then((r) => {
        setOpening(false);
        if (r.ok) {
          const res: Result = { id: link.id, token: link.token, reference: r.reference, email: r.email, paymentStatus: r.paymentStatus, feeCentavos: r.feeCentavos };
          device.set(RESULT_KEY, res);
          setResult(res);
          requestAnimationFrame(() => top.current?.scrollIntoView({ block: "start" }));
        } else setStatus({ kind: "error", code: r.error });
      });
      return;
    }
    const done = device.get<Result>(RESULT_KEY) ?? session.get<Result>(RESULT_KEY);
    if (done) {
      setResult(done);
      // Refresh the payment state: PCCP may have confirmed the transfer since.
      if (done.token) void fetchStatus(done.id, done.token).then((r) => {
        if (r.ok) { const n = { ...done, paymentStatus: r.paymentStatus, feeCentavos: r.feeCentavos ?? done.feeCentavos }; device.set(RESULT_KEY, n); setResult(n); }
        else if (r.error === "payLink") { device.del(RESULT_KEY); session.del(RESULT_KEY); setResult(null); }
      });
      return;
    }
    const draft = session.get<{ values: Values; step: number; reached: number }>(DRAFT_KEY);
    if (draft && draft.values && typeof draft.values === "object") {
      setValues(draft.values);
      const last = live.definition.steps.length - 1;
      setStep(Math.min(Math.max(0, draft.step | 0), last));
      setReached(Math.min(Math.max(0, draft.reached | 0), last));
    }
    const q = new URLSearchParams(window.location.search);
    if (q.get("error")) setStatus({ kind: "error", code: q.get("error") || "unavailable" });
    // The page is built once; the draft key keeps answers across reloads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!enhanced || result || preview) return;
    const id = setTimeout(() => session.set(DRAFT_KEY, { values, step, reached }), 300);
    return () => clearTimeout(id);
  }, [values, step, reached, enhanced, result, preview]);

  const set = (name: string, v: Values[string]) => {
    setValues((s) => ({ ...s, [name]: v }));
    if (errors[name]) setErrors((e) => { const n = { ...e }; delete n[name]; return n; });
  };

  const scrollTop = () =>
    requestAnimationFrame(() => {
      top.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
      top.current?.querySelector<HTMLElement>("[data-step-heading]:not([hidden] *)")?.focus({ preventScroll: true });
    });

  const goTo = (n: number) => { setStep(n); setReached((r) => Math.max(r, n)); setErrors({}); scrollTop(); };

  const showErrors = (e: FormErrors) => {
    setErrors(e);
    const first = Object.keys(e)[0];
    requestAnimationFrame(() => {
      summaryRef.current?.scrollIntoView({ block: "center" });
      formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus({ preventScroll: true });
    });
  };

  const next = () => {
    const e = validateAnswers(def, normalizeAnswers(def, values), step);
    if (Object.keys(e).length) { showErrors(e); return; }
    track("membership_form_step", { step: def.steps[step + 1]?.id ?? "" });
    goTo(step + 1);
  };

  const firstStepWith = (e: FormErrors) => Math.min(...Object.keys(e).map((id) => stepOfField(def, id)).filter((i) => i >= 0), LAST);

  const submit = async (ev: React.FormEvent) => {
    if (!enhanced) return; // native POST to the Worker
    ev.preventDefault();
    if (step < LAST) { next(); return; }
    const all = validateAnswers(def, normalizeAnswers(def, values));
    if (Object.keys(all).length) {
      const firstStep = firstStepWith(all);
      if (firstStep !== step) setStep(firstStep);
      showErrors(all);
      return;
    }
    if (preview) { setStatus({ kind: "error", code: "preview" }); return; }
    setStatus({ kind: "sending" });
    try {
      const res = await fetch(API_PATH, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, locale, startedAt, formRevision: live.revision, [HONEYPOT]: (formRef.current?.elements.namedItem(HONEYPOT) as HTMLInputElement | null)?.value || "" }),
      });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; id?: string; reference?: string; token?: string; feeCentavos?: number; error?: string; errors?: FormErrors };
      if (res.ok && body.ok && body.id && body.reference) {
        track("membership_form_submit", { type });
        const mail = systemField(def, "email");
        const r: Result = { id: body.id, reference: body.reference, token: body.token || "", email: String((mail && values[mail.id]) || ""), paymentStatus: "awaiting", feeCentavos: typeof body.feeCentavos === "number" ? body.feeCentavos : feeOf(def) };
        session.del(DRAFT_KEY);
        device.set(RESULT_KEY, r);
        setResult(r);
        setStatus({ kind: "idle" });
        requestAnimationFrame(() => { top.current?.scrollIntoView({ block: "start" }); top.current?.querySelector<HTMLElement>("[data-pay-heading]")?.focus({ preventScroll: true }); });
        return;
      }
      if (body.error === "formChanged") { setStatus({ kind: "error", code: "formChanged" }); return; }
      if (body.errors && Object.keys(body.errors).length) {
        setStep(firstStepWith(body.errors));
        setStatus({ kind: "idle" });
        showErrors(body.errors);
        return;
      }
      setStatus({ kind: "error", code: body.error === "rateLimited" ? "rateLimited" : "unavailable" });
    } catch {
      setStatus({ kind: "error", code: "network" });
    }
  };

  const errText = (field: Field, code: FormErrorCode) =>
    code === "requiredChoice" && field.type === "membershipType" ? t("form.errors.requiredType")
      : code === "choice" ? t(field.type === "membershipType" ? "form.errors.requiredType" : "form.errors.requiredChoice")
      : t(`form.errors.${code}`);
  const visible = (n: number) => !enhanced || step === n;
  const errorCount = Object.keys(errors).length;
  const stepTitle = (i: number) => (i < def.steps.length ? locText(def.steps[i].title, locale) : t("form.steps.payment"));
  const total = def.steps.length + 1;

  // ---- layout --------------------------------------------------------------------------------------------------
  const rail = (
    <aside className="lg:sticky lg:top-28 lg:self-start">
      {enhanced && (
        <ol className="hidden border-t-2 border-navy lg:block" aria-label={t("form.title")}>
          {[...def.steps.map((s) => s.id), "payment"].map((k, i) => {
            const current = result ? i === def.steps.length : i === step;
            // In the admin preview every step can be opened, so only the steps before the one shown count as done.
            const done = result ? i < def.steps.length : i < step || (!preview && i <= reached && i !== step);
            const canGo = !result && i <= reached && i !== step && i < def.steps.length;
            const inner = (
              <>
                <span
                  className={`flex h-8 w-8 flex-none items-center justify-center rounded-full text-sm font-bold tabular-nums transition-colors duration-300 ${
                    current ? "bg-red text-white" : done ? "bg-navy text-white" : "border border-[#B9C3CF] text-slate"
                  }`}
                >
                  {done && !current ? <Check aria-hidden className="h-4 w-4" /> : i + 1}
                </span>
                <span className={`text-[0.975rem] font-semibold ${current ? "text-navy" : done ? "text-navy" : "text-slate"}`}>{stepTitle(i)}</span>
              </>
            );
            return (
              <li key={k} aria-current={current ? "step" : undefined} className="border-b border-line">
                {canGo ? (
                  <button type="button" onClick={() => goTo(i)} className="flex w-full items-center gap-4 py-4 text-left transition-colors hover:bg-warm/70">{inner}</button>
                ) : (
                  <span className="flex items-center gap-4 py-4">{inner}</span>
                )}
              </li>
            );
          })}
        </ol>
      )}
      <div className={enhanced ? "mt-10 hidden lg:block" : ""}>
        <h2 className="font-display text-[1.6rem] font-extrabold leading-tight tracking-[-0.03em] text-navy">{t("form.title")}</h2>
        <p className="mt-4 text-[0.975rem] leading-relaxed text-slate">{t("form.intro")}</p>
        <p className="mt-3 text-[0.975rem] leading-relaxed text-slate">{t("form.confidential")}</p>
        {enhanced && !result && !preview && <p className="mt-3 text-sm text-slate">{t("form.draftSaved")}</p>}
        {emailHref && !result && (
          <p className="mt-6 border-t border-line pt-5 text-sm text-slate">
            <span className="font-semibold text-navy">{t("form.alt.title")}</span> {t("form.alt.body")}{" "}
            <a href={emailHref} className="whitespace-nowrap font-semibold text-navy underline underline-offset-4 hover:text-red">{email}</a>
          </p>
        )}
      </div>
    </aside>
  );

  const shown = result ? def.steps.length : step;
  const mobileProgress = enhanced && (
    <div className="mb-6 lg:hidden">
      <p className="flex items-baseline justify-between gap-4 text-sm">
        <span className="font-semibold text-navy">{stepTitle(shown)}</span>
        <span className="tabular-nums text-slate">{t("form.stepOf", { n: shown + 1, total })}</span>
      </p>
      <span className="mt-2 block h-1 overflow-hidden rounded-full bg-line">
        <span className="block h-full rounded-full bg-navy transition-[width] duration-500" style={{ width: `${((shown + 1) / total) * 100}%` }} />
      </span>
    </div>
  );

  if (opening) {
    return (
      <div ref={top} id="application" role="status" className="flex scroll-mt-28 items-center gap-3 bg-white p-10 text-[1.0125rem] text-slate">
        <Loader2 aria-hidden className="h-5 w-5 animate-spin text-navy" />{t("form.pay.opening")}
      </div>
    );
  }

  if (result) {
    return (
      <div ref={top} id="application" className="grid scroll-mt-28 gap-10 lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] lg:gap-14">
        {rail}
        <div className="min-w-0">{mobileProgress}<Payment result={result} fee={owed} onReported={() => { const n: Result = { ...result, paymentStatus: "reported" }; device.set(RESULT_KEY, n); setResult(n); }}
          onNew={() => { device.del(RESULT_KEY); session.del(RESULT_KEY); session.del(DRAFT_KEY); setResult(null); setValues({}); setStep(0); setReached(0); setStartedAt(String(Date.now())); scrollTop(); }} /></div>
      </div>
    );
  }

  return (
    <div ref={top} id="application" className="grid scroll-mt-28 gap-10 lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] lg:gap-14">
      {rail}
      <div className="min-w-0">
        {mobileProgress}
        {preview && (
          <p className="mb-3 flex items-center gap-2 rounded-[6px] bg-navy px-4 py-3 text-sm font-semibold text-white"><Eye aria-hidden className="h-4 w-4" />{t("form.previewNote")}</p>
        )}
        <form ref={formRef} action={API_PATH} method="post" noValidate={enhanced} onSubmit={submit} className="bg-white p-6 sm:p-10 lg:p-12">
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="startedAt" value={startedAt} />
          <input type="hidden" name="formRevision" value={live.revision} />
          <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label>Fax<input type="text" name={HONEYPOT} tabIndex={-1} autoComplete="off" defaultValue="" /></label>
          </div>

          {!enhanced && <NoJsMessages fee={fee} />}
          {status.kind === "error" && (
            <div role="alert" className="mb-8 bg-red/[0.07] px-5 py-4 text-[0.975rem] text-red-deep">
              {t(`form.errors.${status.code}`, { defaultValue: t("form.errors.unavailable") })}
              {emailHref && status.code !== "preview" && <> <a href={emailHref} className="font-semibold underline underline-offset-4">{t("form.alt.title")}</a></>}
            </div>
          )}
          <div ref={summaryRef} aria-live="assertive">
            {errorCount > 0 && <p className="mb-8 bg-red/[0.07] px-5 py-4 font-semibold text-red-deep">{t("form.errors.summary", { count: errorCount })}</p>}
          </div>

          {def.steps.map((s, i) => (
            <div key={s.id} hidden={!visible(i)} className={enhanced || i === 0 ? "" : "mt-16"}>
              {stepHeading(i)}
              {enhanced && s.kind === "review" && review()}
              {s.sections.map((sec, j) => sectionBlock(sec, j))}
            </div>
          ))}

          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-8">
            {enhanced && step > 0 ? (
              <button type="button" onClick={() => goTo(step - 1)} className="btn btn-outline"><ArrowLeft aria-hidden className="h-4 w-4" />{t("form.back")}</button>
            ) : <span className="text-sm text-slate">{t("form.required")}</span>}
            {enhanced && step < LAST ? (
              <button key="next" type="submit" className="btn btn-primary">{t("form.next")}<ArrowRight aria-hidden className="arrow h-4 w-4" /></button>
            ) : (
              <button key="submit" type="submit" disabled={status.kind === "sending"} className="btn btn-red disabled:cursor-wait disabled:opacity-80">
                {status.kind === "sending" ? <><Loader2 aria-hidden className="h-4 w-4 animate-spin" />{t("form.sending")}</> : <>{t("form.submit")}<ArrowRight aria-hidden className="arrow h-4 w-4" /></>}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );

  // ---- pieces (plain functions, so inputs keep their identity between renders) ----------------------------------
  function stepHeading(n: number) {
    const s = def.steps[n];
    const intro = locText(s.intro, locale);
    return (
      <div>
        <h2 data-step-heading tabIndex={-1} className={H2}>
          {enhanced ? <span className="sr-only">{t("form.stepOf", { n: n + 1, total })}: </span> : <span className="mr-3 tabular-nums text-red">{String(n + 1).padStart(2, "0")}</span>}
          {locText(s.title, locale)}
        </h2>
        {intro && <p className="mt-3 max-w-2xl whitespace-pre-line text-[1.0125rem] text-slate">{intro}</p>}
      </div>
    );
  }

  function sectionBlock(sec: Section, j: number) {
    // Before the applicant chooses a type, sections limited to some types stay hidden (all show without JavaScript).
    if (enhanced && !sectionShown(sec, values, type, true)) return null;
    const title = titleOf(sec, enhanced ? type : "", locale);
    const description = locText(sec.description, locale);
    const toggleKey = TOGGLE_PREFIX + sec.id;
    const open = !sec.toggle || values[toggleKey] === true || !enhanced;
    const fields = sec.fields.filter((f) => !enhanced || !f.showFor?.length || f.showFor.includes(type));
    const onlyType = fields.length === 1 && fields[0].type === "membershipType";
    if (onlyType) return <div key={sec.id} className="mt-8">{fieldBlock(fields[0], sec)}</div>;
    const consentOnly = fields.length > 0 && fields.every((f) => f.type === "consent" || f.type === "content");
    const body = (
      <>
        {description && <p className="mt-2 max-w-2xl whitespace-pre-line text-[0.95rem] text-slate">{description}</p>}
        {sec.toggle && (
          <label className="mt-4 flex cursor-pointer items-start gap-4">
            <input type="checkbox" name={toggleKey} value="on" checked={values[toggleKey] === true} onChange={(e) => set(toggleKey, e.target.checked)} className={BOX} />
            <span className="text-[1.0125rem] leading-relaxed text-ink">{locText(sec.toggle, locale)}</span>
          </label>
        )}
        {open && fields.length > 0 && (
          consentOnly
            ? <div className={sec.toggle ? "mt-4" : ""}>{fields.map((f) => fieldBlock(f, sec))}</div>
            : <div className={`${title || sec.toggle || description ? "mt-5" : ""} grid gap-x-6 gap-y-7 md:grid-cols-2`}>{fields.map((f) => fieldBlock(f, sec))}</div>
        )}
      </>
    );
    const space = j === 0 ? "mt-8" : "mt-12";
    if (!title) return <div key={sec.id} className={space}>{body}</div>;
    return (
      <fieldset key={sec.id} className={space}>
        <legend className={LEGEND}>{title}{sec.toggle && <span className="ml-2 text-sm font-medium text-slate">({t("form.optional")})</span>}</legend>
        {body}
      </fieldset>
    );
  }

  function fieldBlock(f: Field, sec: Section) {
    if (enhanced && f.type !== "membershipType" && !fieldShown(f, sec, values, type)) return null;
    if (f.type === "content") {
      const help = locText(f.help, locale);
      return (
        <div key={f.id} className="md:col-span-2">
          <p className="whitespace-pre-line text-[1.0125rem] leading-relaxed text-ink">{locText(f.label, locale)}</p>
          {help && <p className="mt-1 whitespace-pre-line text-sm text-slate">{help}</p>}
        </div>
      );
    }
    if (f.type === "membershipType") return typeChoice(f);
    if (f.type === "consent") return consent(f);
    const id = `f-${f.id}`;
    const required = enhanced ? fieldRequired(f, type) : f.required && !f.optionalFor?.length;
    const label = labelOf(f, enhanced ? type : "", locale);
    const hint = helpOf(f, enhanced ? type : "", locale);
    const err = errors[f.id];
    const describedBy = [hint ? `${id}-hint` : "", err ? `${id}-err` : ""].filter(Boolean).join(" ") || undefined;
    const span = f.width === "half" ? "" : "md:col-span-2";
    const req = required ? <Req /> : <span className="ml-2 text-sm font-medium text-slate">({t("form.optional")})</span>;
    const ph = locText(f.placeholder, locale) || undefined;

    if (f.type === "radio" || f.type === "checkboxes") {
      const multi = f.type === "checkboxes";
      const list = Array.isArray(values[f.id]) ? (values[f.id] as string[]) : [];
      return (
        <fieldset key={f.id} className={`min-w-0 ${span}`} aria-describedby={describedBy}>
          <legend className="text-[0.95rem] font-semibold text-ink">{label}{req}</legend>
          {hint && <p id={`${id}-hint`} className="mt-1 text-sm text-slate">{hint}</p>}
          <div className={`mt-3 grid gap-2 ${(f.options?.length ?? 0) > 4 ? "sm:grid-cols-2" : ""}`}>
            {(f.options ?? []).map((o) => {
              const checked = multi ? list.includes(o.id) : values[f.id] === o.id;
              const desc = locText(o.description, locale);
              return (
                <label key={o.id} className="flex min-h-[3rem] cursor-pointer items-start gap-3 rounded-[6px] border border-line px-4 py-3 transition-colors hover:border-navy has-[:checked]:border-navy has-[:checked]:bg-navy/[0.04] has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-navy/25">
                  <input
                    type={multi ? "checkbox" : "radio"} name={f.id} value={o.id} checked={checked}
                    onChange={(e) => set(f.id, multi ? (e.target.checked ? [...list, o.id] : list.filter((x) => x !== o.id)) : o.id)}
                    aria-invalid={err ? true : undefined} className="mt-0.5 h-5 w-5 flex-none cursor-pointer accent-[var(--color-navy)]"
                  />
                  <span className="text-[0.975rem] leading-snug text-ink">{locText(o.label, locale)}{desc && <span className="mt-0.5 block text-sm text-slate">{desc}</span>}</span>
                </label>
              );
            })}
          </div>
          {err && <ErrorMsg id={`${id}-err`}>{errText(f, err)}</ErrorMsg>}
        </fieldset>
      );
    }

    const v = typeof values[f.id] === "string" ? (values[f.id] as string) : "";
    const max = maxOf(f);
    const common = {
      id, name: f.id, required, value: v, placeholder: ph,
      onChange: (e: { target: { value: string } }) => set(f.id, e.target.value),
      "aria-invalid": err ? true : undefined, "aria-describedby": describedBy,
    };
    const long = f.type === "textarea";
    const showCount = long && !!max && max >= 1000;
    let input: ReactNode;
    if (long) input = <textarea {...common} maxLength={max} rows={f.rows ?? 4} autoComplete={f.autocomplete ?? "off"} className={`${INPUT} resize-y leading-relaxed`} />;
    else if (f.type === "select") {
      input = (
        <span className="relative block">
          <select {...common} className={`${INPUT} min-h-[3rem] appearance-none pr-12`}>
            <option value="">{ph ?? t("form.choose")}</option>
            {(f.options ?? []).map((o) => <option key={o.id} value={o.id}>{locText(o.label, locale)}</option>)}
          </select>
          <ChevronDown aria-hidden className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate" />
        </span>
      );
    } else {
      const htmlType = f.type === "email" ? "email" : f.type === "phone" ? "tel" : f.type === "url" ? "url" : f.type === "date" ? "date" : "text";
      input = (
        <input
          {...common} type={htmlType} maxLength={f.type === "number" || f.type === "date" ? undefined : max}
          inputMode={f.type === "number" ? "decimal" : undefined} autoComplete={f.autocomplete ?? "off"} className={`${INPUT} min-h-[3rem]`}
        />
      );
    }
    return (
      <div key={f.id} className={`min-w-0 ${span}`}>
        <label htmlFor={id} className={`block font-semibold text-ink ${showCount ? "text-[1.05rem] leading-snug" : "text-[0.95rem]"}`}>{label}{req}</label>
        {long && hint && <p id={`${id}-hint`} className="mt-1 text-sm text-slate">{hint}</p>}
        <div className="mt-2">{input}</div>
        {!long && hint && <p id={`${id}-hint`} className="mt-1.5 text-sm text-slate">{hint}</p>}
        <div className="flex items-start justify-between gap-4">
          {err ? <ErrorMsg id={`${id}-err`}>{errText(f, err)}</ErrorMsg> : <span />}
          {showCount && enhanced && max && (
            <span className={`mt-2 flex-none text-xs tabular-nums ${v.length > max * 0.9 ? "text-red-deep" : "text-slate"}`}>{t("form.chars", { n: v.length.toLocaleString(), max: max.toLocaleString() })}</span>
          )}
        </div>
      </div>
    );
  }

  function typeChoice(f: Field) {
    const err = errors[f.id];
    const opts = f.options ?? [];
    return (
      <div key={f.id} className="md:col-span-2">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2 border-y border-line py-6">
          <div>
            <p className="text-sm font-semibold text-slate">{t("form.fee.label")}</p>
            <p className="mt-1 font-display text-[clamp(2rem,3.4vw,2.75rem)] font-extrabold leading-none tracking-[-0.02em] tabular-nums text-navy">{fee}</p>
          </div>
          <p className="text-[0.95rem] text-slate">{t("form.fee.note")}</p>
        </div>
        <fieldset className="mt-8" aria-describedby={err ? `err-${f.id}` : undefined}>
          <legend className={LEGEND}>{locText(f.label, locale)}<Req /></legend>
          {locText(f.help, locale) && <p className="mt-1 text-sm text-slate">{locText(f.help, locale)}</p>}
          <div className={`mt-4 grid gap-3 ${opts.length === 2 || opts.length === 4 ? "md:grid-cols-2" : opts.length > 1 ? "md:grid-cols-3" : ""}`}>
            {opts.map((o) => (
              <label
                key={o.id}
                className="group relative flex min-h-[9.5rem] cursor-pointer flex-col rounded-[6px] border border-[#7A8899] bg-white p-5 transition-[border-color,box-shadow,background-color] duration-200 hover:border-navy has-[:checked]:border-navy has-[:checked]:bg-navy has-[:checked]:text-white has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-navy/30 has-[:focus-visible]:ring-offset-2"
              >
                <input
                  type="radio" name={f.id} value={o.id} required className="sr-only"
                  checked={values[f.id] === o.id} onChange={() => set(f.id, o.id)}
                  aria-invalid={err ? true : undefined}
                />
                <span aria-hidden className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#7A8899] transition-colors group-has-[:checked]:border-white">
                  <span className="h-2.5 w-2.5 scale-0 rounded-full bg-white transition-transform duration-200 group-has-[:checked]:scale-100" />
                </span>
                <span className="mt-auto pt-6 font-display text-[1.2rem] font-extrabold leading-tight tracking-[-0.01em] text-navy group-has-[:checked]:text-white">{locText(o.label, locale)}</span>
                {locText(o.description, locale) && <span className="mt-1.5 text-[0.925rem] leading-snug text-slate group-has-[:checked]:text-white/85">{locText(o.description, locale)}</span>}
              </label>
            ))}
          </div>
          {err && <ErrorMsg id={`err-${f.id}`}>{errText(f, err)}</ErrorMsg>}
        </fieldset>
      </div>
    );
  }

  function consent(f: Field) {
    const id = `f-${f.id}`;
    const err = errors[f.id];
    const help = locText(f.help, locale);
    return (
      <div key={f.id} className="mt-5 md:col-span-2">
        <div className="flex items-start gap-4">
          <input
            id={id} type="checkbox" name={f.id} value="on" required={f.required} checked={values[f.id] === true}
            onChange={(e) => set(f.id, e.target.checked)} aria-invalid={err ? true : undefined} aria-describedby={err ? `${id}-err` : help ? `${id}-hint` : undefined}
            className={BOX}
          />
          <label htmlFor={id} className="cursor-pointer text-[1.0125rem] leading-relaxed text-ink">
            {locText(f.label, locale)}
            {f.privacyLink && <>{" "}<LLink to="privacy" target="_blank" className="font-semibold text-navy underline underline-offset-4 hover:text-red">{t("form.privacyLink")}</LLink>.</>}
            {f.required ? <Req /> : <span className="ml-2 text-sm font-medium text-slate">({t("form.optional")})</span>}
          </label>
        </div>
        {help && <p id={`${id}-hint`} className="ml-10 mt-1 text-sm text-slate">{help}</p>}
        {err && <div className="ml-10"><ErrorMsg id={`${id}-err`}>{errText(f, err)}</ErrorMsg></div>}
      </div>
    );
  }

  function review() {
    const groups = def.steps.slice(0, LAST).map((s, i) => {
      const rows: ReactNode[] = [];
      for (const sec of s.sections) {
        if (!sectionShown(sec, values, type)) continue;
        const secTitle = titleOf(sec, type, locale);
        for (const f of sec.fields) {
          if (!isInput(f.type) || f.type === "consent") continue;
          if (f.type !== "membershipType" && !fieldShown(f, sec, values, type)) continue;
          const v = answerText(f, values[f.id], locale);
          if (!v && sec.toggle) continue;
          const name = labelOf(f, type, locale);
          rows.push(
            <div key={f.id} className="grid gap-1 py-3 sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)] sm:gap-6">
              <dt className="text-sm text-slate">{sec.toggle && secTitle ? `${secTitle}: ${name.toLowerCase()}` : name}</dt>
              <dd className={`min-w-0 whitespace-pre-line break-words text-[0.975rem] ${v ? (f.type === "membershipType" ? "font-semibold text-ink" : "text-ink") : "italic text-slate"}`}>
                {v || t("form.review.empty")}{f.type === "membershipType" && v && <span className="font-normal text-slate"> · {fee}</span>}
              </dd>
            </div>,
          );
        }
      }
      const title = locText(s.title, locale);
      return rows.length ? (
        <section key={s.id} className="border-t border-line pt-5">
          <div className="flex items-baseline justify-between gap-4">
            <h3 className="text-base font-bold text-navy">{title}</h3>
            <button type="button" onClick={() => goTo(i)} className="text-sm font-semibold text-navy underline underline-offset-4 hover:text-red">
              {t("form.review.edit")}<span className="sr-only">: {title}</span>
            </button>
          </div>
          <dl className="mt-2 divide-y divide-line/70">{rows}</dl>
        </section>
      ) : null;
    });
    return <div className="mt-8 space-y-8">{groups}</div>;
  }
}

/** Shown after a successful submission: how to pay, the reference, and a short form to report the transfer. */
function Payment({ result, fee, onReported, onNew }: { result: Result; fee: string; onReported: () => void; onNew: () => void }) {
  const { t } = useTranslation("membership");
  const locale = useLocale();
  const [link, setLink] = useState("");
  useEffect(() => { if (result.token) setLink(payLink(window.location.origin, locale, result.id, result.token)); }, [result.id, result.token, locale]);
  const paid = result.paymentStatus === "confirmed";
  const reported = result.paymentStatus === "reported";
  const [vals, setVals] = useState<Record<PaymentField, string>>({ paidOn: "", payerName: "" });
  const [errs, setErrs] = useState<PaymentErrors & { receipt?: ReceiptError }>({});
  const [receipt, setReceipt] = useState<File | null>(null);
  const [replacing, setReplacing] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [err, setErr] = useState("unavailable");
  const b = PAYMENT.bank;

  const report = async (e: React.FormEvent) => {
    e.preventDefault();
    const p = normalizePayment(vals);
    const v: PaymentErrors & { receipt?: ReceiptError } = validatePayment(p);
    const r = checkReceiptFile(receipt);
    if (r) v.receipt = r;
    if (Object.keys(v).length) {
      setErrs(v);
      requestAnimationFrame(() => document.getElementById(`p-${v.paidOn ? "paidOn" : v.receipt ? "receipt" : "payerName"}`)?.focus());
      return;
    }
    setErrs({});
    setState("sending");
    try {
      const fd = new FormData();
      fd.set("id", result.id); fd.set("token", result.token);
      fd.set("paidOn", p.paidOn); fd.set("payerName", p.payerName);
      fd.set(RECEIPT.field, receipt as File);
      const res = await fetch(PAYMENT_API_PATH, { method: "POST", body: fd });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; errors?: PaymentErrors & { receipt?: ReceiptError } };
      if (res.ok && body.ok) { setState("done"); setReplacing(false); onReported(); track("membership_payment_report"); return; }
      if (body.errors) { setErrs(body.errors); setState("idle"); return; }
      setErr(body.error === "forbidden" ? "forbidden" : "unavailable");
      setState("error");
    } catch { setErr("network"); setState("error"); }
  };

  const rows: [string, string, boolean][] = [
    [t("form.pay.accountName"), b.accountName, true],
    [t("form.pay.accountNumber"), b.accountNumber, true],
    [t("form.pay.bankName"), b.bankName, false],
    [t("form.pay.swift"), b.swift, true],
    [t("form.pay.branch"), `${b.branch}, ${b.branchAddress}`, false],
  ];
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div id="payment" className="space-y-3">
      <section className="bg-white p-6 sm:p-10 lg:p-12">
        <p className="flex items-center gap-3 text-sm font-semibold text-navy">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-navy text-white"><Check aria-hidden className="h-4 w-4" /></span>
          {t(paid ? "form.pay.paidBadge" : "form.pay.received")}
        </p>
        <h2 data-pay-heading tabIndex={-1} className={`mt-6 ${H2}`}>{t(paid ? "form.pay.paidTitle" : "form.pay.title")}</h2>
        <p className="mt-4 max-w-2xl text-[1.0125rem] text-slate">{t(paid ? "form.pay.paidLede" : "form.pay.lede")}</p>

        <div className="mt-10 grid gap-px overflow-hidden rounded-[6px] bg-line sm:grid-cols-2">
          <div className="bg-navy p-6 text-white">
            <p className="text-sm text-white/75">{t("form.pay.reference")}</p>
            <p className="mt-2 flex flex-wrap items-center gap-3">
              <span className="font-mono text-[clamp(1.5rem,2.6vw,2rem)] font-bold tracking-[0.06em]">{result.reference}</span>
              <CopyButton value={result.reference} what={t("form.pay.reference")} dark />
            </p>
            <p className="mt-2 text-sm text-white/75">{t("form.pay.referenceHint")}</p>
          </div>
          <div className="bg-warm p-6">
            <p className="text-sm text-slate">{t("form.pay.amount")}</p>
            <p className="mt-2 font-display text-[clamp(1.8rem,3vw,2.4rem)] font-extrabold leading-none tracking-[-0.02em] tabular-nums text-navy">{fee}</p>
            <p className="mt-3 text-sm text-slate">{t("form.pay.method")}</p>
          </div>
        </div>

        <dl className="mt-8 border-t-2 border-navy">
          {rows.map(([k, v, copy]) => (
            <div key={k} className="grid gap-1 border-b border-line py-4 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)_auto] sm:items-center sm:gap-6">
              <dt className="text-sm text-slate">{k}</dt>
              <dd className="min-w-0 break-words text-[1.0125rem] font-semibold text-ink">{v}</dd>
              <dd className="sm:justify-self-end">{copy ? <CopyButton value={v} what={k} /> : null}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-5 text-sm text-slate">{t("form.pay.international")}</p>
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 print:hidden">
          <button type="button" onClick={() => { track("membership_payment_print"); window.print(); }} className="btn btn-outline"><Printer aria-hidden className="h-4 w-4" />{t("form.pay.print")}</button>
          {result.email && <p className="text-sm text-slate">{t("form.pay.emailed", { email: result.email })}</p>}
        </div>
      </section>

      {link && !paid && (
        <section className="bg-white p-6 sm:p-10 lg:p-12 print:hidden" aria-labelledby="pay-later-title">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-12">
            <div>
              <h3 id="pay-later-title" className="font-display text-[1.45rem] font-extrabold tracking-[-0.02em] text-navy">{t("form.pay.laterTitle")}</h3>
              <p className="mt-3 text-[1.0125rem] text-slate">{t("form.pay.laterBody")}</p>
            </div>
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-sm font-semibold text-navy"><Link2 aria-hidden className="h-4 w-4" />{t("form.pay.linkLabel")}</p>
              <p className="mt-2 break-all rounded-[6px] border border-line bg-warm px-4 py-3 font-mono text-[0.8125rem] leading-relaxed text-ink">{link}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <CopyButton value={link} what={t("form.pay.linkLabel")} />
                {result.email && (
                  <a
                    href={`mailto:${result.email}?subject=${encodeURIComponent(t("form.pay.mailSubject", { ref: result.reference }))}&body=${encodeURIComponent(t("form.pay.mailBody", { ref: result.reference, link, fee }))}`}
                    onClick={() => track("membership_pay_link_email")}
                    className="inline-flex min-h-[2.75rem] items-center gap-2 rounded-[6px] px-3 text-sm font-semibold text-navy transition-colors hover:bg-warm"
                  ><Mail aria-hidden className="h-4 w-4" />{t("form.pay.mailMe")}</a>
                )}
              </div>
              <p className="mt-3 text-sm text-slate">{t("form.pay.linkPrivate")}</p>
            </div>
          </div>
        </section>
      )}

      <section className="bg-white p-6 sm:p-10 lg:p-12 print:hidden">
        <h3 className="font-display text-[1.45rem] font-extrabold tracking-[-0.02em] text-navy">{t(paid ? "form.pay.report.paidTitle" : "form.pay.report.title")}</h3>
        {paid ? (
          <p role="status" className="mt-4 flex items-start gap-3 text-[1.0125rem] text-ink">
            <Check aria-hidden className="mt-1 h-5 w-5 flex-none text-navy" />{t("form.pay.report.confirmed", { ref: result.reference })}
          </p>
        ) : (state === "done" || reported) && !replacing ? (
          <div role="status" className="mt-4">
            <p className="flex items-start gap-3 text-[1.0125rem] text-ink">
              <Check aria-hidden className="mt-1 h-5 w-5 flex-none text-navy" />{t("form.pay.report.done", { ref: result.reference })}
            </p>
            <button type="button" className="mt-4 text-[0.95rem] font-semibold text-navy underline underline-offset-4 hover:text-red"
              onClick={() => { setReplacing(true); setState("idle"); setReceipt(null); setErrs({}); }}>{t("form.pay.report.replace")}</button>
          </div>
        ) : (
          <form onSubmit={report} noValidate className="mt-2">
            <p className="max-w-2xl text-[1.0125rem] text-slate">{t("form.pay.report.lede")}</p>
            {state === "error" && <p role="alert" className="mt-5 bg-red/[0.07] px-5 py-4 text-red-deep">{t(`form.errors.${err}`)}</p>}
            <div className="mt-6 grid gap-x-6 gap-y-6 md:grid-cols-2">
              <div className="md:col-span-2">
                <ReceiptInput file={receipt} error={errs.receipt}
                  onChange={(f) => { setReceipt(f); setErrs((x) => ({ ...x, receipt: f ? checkReceiptFile(f) ?? undefined : undefined })); }} />
              </div>
              {(Object.keys(PAYMENT_FIELDS) as PaymentField[]).map((f) => {
                const id = `p-${f}`;
                const optional = f === "payerName";
                const hint = t(`form.pay.hints.${f}`, { defaultValue: "" });
                const desc = [hint ? `${id}-hint` : "", errs[f] ? `${id}-err` : ""].filter(Boolean).join(" ") || undefined;
                return (
                  <div key={f} className="min-w-0">
                    <label htmlFor={id} className="block text-[0.95rem] font-semibold text-ink">
                      {t(`form.pay.fields.${f}`)}{optional ? <span className="ml-2 text-sm font-medium text-slate">({t("form.optional")})</span> : <Req />}
                    </label>
                    <input
                      id={id} name={f} type={f === "paidOn" ? "date" : "text"} max={f === "paidOn" ? today : undefined} maxLength={PAYMENT_FIELDS[f].max}
                      value={vals[f]} onChange={(e) => { setVals((s) => ({ ...s, [f]: e.target.value })); if (errs[f]) setErrs((x) => ({ ...x, [f]: undefined })); }}
                      aria-invalid={errs[f] ? true : undefined} aria-describedby={desc} className={`${INPUT} mt-2 min-h-[3rem]`}
                    />
                    {hint && <p id={`${id}-hint`} className="mt-1.5 text-sm text-slate">{hint}</p>}
                    {errs[f] && <ErrorMsg id={`${id}-err`}>{t(errs[f] === "required" ? "form.errors.required" : `form.errors.${errs[f]}`)}</ErrorMsg>}
                  </div>
                );
              })}
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
              <button type="submit" disabled={state === "sending"} className="btn btn-primary disabled:cursor-wait disabled:opacity-80">
                {state === "sending" ? <><Loader2 aria-hidden className="h-4 w-4 animate-spin" />{t("form.pay.report.sending")}</> : t("form.pay.report.submit")}
              </button>
              {replacing && <button type="button" className="text-[0.95rem] font-semibold text-slate underline underline-offset-4 hover:text-navy" onClick={() => { setReplacing(false); setReceipt(null); setErrs({}); }}>{t("form.pay.receipt.keep")}</button>}
              {!link && !replacing && <p className="max-w-md text-sm text-slate">{t("form.pay.later")}</p>}
            </div>
          </form>
        )}
      </section>

      <section className="bg-white p-6 sm:p-10 lg:p-12 print:hidden">
        <h3 className="font-display text-[1.45rem] font-extrabold tracking-[-0.02em] text-navy">{t("form.after.title")}</h3>
        <ol className="mt-6 border-t-2 border-navy">
          {[0, 1, 2].map((i) => (
            <li key={i} className="grid grid-cols-[2.5rem_1fr] gap-4 border-b border-line py-4">
              <span className="font-display text-lg font-extrabold tabular-nums text-red">{String(i + 1).padStart(2, "0")}</span>
              <span className="text-[1.0125rem] text-ink">{t(`form.after.${i}`)}</span>
            </li>
          ))}
        </ol>
        <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
          <LLink to="membership" className="link-arrow">{t("form.backToMembership")}<ArrowRight aria-hidden className="h-4 w-4" /></LLink>
          <button type="button" onClick={onNew} className="inline-flex items-center gap-2 text-sm font-semibold text-slate underline-offset-4 hover:text-navy hover:underline"><RotateCcw aria-hidden className="h-4 w-4" />{t("form.pay.newApplication")}</button>
        </div>
      </section>
    </div>
  );
}

function CopyButton({ value, what, dark = false }: { value: string; what: string; dark?: boolean }) {
  const { t } = useTranslation("membership");
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* clipboard blocked */ }
  };
  return (
    <button
      type="button" onClick={copy} aria-label={t("form.pay.copyLabel", { what })}
      className={`inline-flex min-h-[2.75rem] items-center gap-2 rounded-[6px] px-3 text-sm font-semibold transition-colors print:hidden ${
        dark ? "text-white/90 hover:bg-white/10" : "text-navy hover:bg-warm"
      }`}
    >
      {copied ? <Check aria-hidden className="h-4 w-4" /> : <Copy aria-hidden className="h-4 w-4" />}
      <span aria-live="polite">{copied ? t("form.pay.copied") : t("form.pay.copy")}</span>
    </button>
  );
}

/** Without JavaScript the Worker redirects back here with #application-sent or #application-error; CSS :target shows
 *  the matching message. The payment details are included so the applicant can pay without the scripted screen. */
function NoJsMessages({ fee }: { fee: string }) {
  const { t } = useTranslation("membership");
  const b = PAYMENT.bank;
  return (
    <>
      <div id="application-sent" tabIndex={-1} className="mb-10 hidden bg-navy px-6 py-6 text-white target:block">
        <p className="font-display text-xl font-extrabold">{t("form.nojs.sent")}</p>
        <p className="mt-2 text-white/90">{t("form.nojs.pay")}</p>
        <dl className="mt-4 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
          <dt className="text-white/75">{t("form.pay.amount")}</dt><dd className="font-semibold">{fee}</dd>
          <dt className="text-white/75">{t("form.pay.accountName")}</dt><dd className="font-semibold">{b.accountName}</dd>
          <dt className="text-white/75">{t("form.pay.accountNumber")}</dt><dd className="font-semibold">{b.accountNumber}</dd>
          <dt className="text-white/75">{t("form.pay.bankName")}</dt><dd className="font-semibold">{b.bankName}</dd>
          <dt className="text-white/75">{t("form.pay.swift")}</dt><dd className="font-semibold">{b.swift}</dd>
          <dt className="text-white/75">{t("form.pay.branch")}</dt><dd className="font-semibold">{b.branch}, {b.branchAddress}</dd>
        </dl>
      </div>
      <div id="application-error" tabIndex={-1} className="mb-8 hidden bg-red/[0.07] px-5 py-4 text-red-deep target:block">{t("form.errors.unavailable")}</div>
    </>
  );
}

/** The payment receipt picker: a large drop area with a real file input, then the chosen file with a preview. */
function ReceiptInput({ file, error, onChange }: { file: File | null; error?: ReceiptError; onChange: (f: File | null) => void }) {
  const { t } = useTranslation("membership");
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  useEffect(() => {
    if (!file || !file.type.startsWith("image/")) { setPreview(null); return; }
    const u = URL.createObjectURL(file); setPreview(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  const size = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
  const desc = ["p-receipt-hint", error ? "p-receipt-err" : ""].filter(Boolean).join(" ");
  return (
    <div>
      <p id="p-receipt-label" className="block text-[0.95rem] font-semibold text-ink">{t("form.pay.fields.receipt")}<Req /></p>
      <p id="p-receipt-hint" className="mt-1 text-sm text-slate">{t("form.pay.hints.receipt")}</p>
      <input ref={input} id="p-receipt" name={RECEIPT.field} type="file" accept={RECEIPT.accept} className="peer sr-only"
        aria-labelledby="p-receipt-label" aria-describedby={desc} aria-invalid={error ? true : undefined}
        onChange={(e) => { onChange(e.target.files?.[0] ?? null); e.target.value = ""; }} />
      {file ? (
        <div className={`mt-3 flex items-center gap-4 border bg-white p-3 pr-4 ${error ? "border-red" : "border-line"}`}>
          {preview
            ? <img src={preview} alt="" className="h-16 w-16 flex-none border border-line bg-warm object-cover object-top" />
            : <span className="grid h-16 w-16 flex-none place-items-center bg-warm text-navy"><FileText aria-hidden className="h-7 w-7" /></span>}
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold text-ink">{file.name}</span>
            <span className="block text-sm text-slate">{size(file.size)}</span>
          </span>
          <button type="button" onClick={() => input.current?.click()} className="hidden text-sm font-semibold text-navy underline underline-offset-4 hover:text-red sm:inline">{t("form.pay.receipt.change")}</button>
          <button type="button" onClick={() => onChange(null)} aria-label={`${t("form.pay.receipt.remove")}: ${file.name}`}
            className="grid h-10 w-10 flex-none place-items-center text-slate hover:bg-warm hover:text-red-deep"><X aria-hidden className="h-5 w-5" /></button>
        </div>
      ) : (
        <label htmlFor="p-receipt"
          onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files?.[0]; if (f) onChange(f); }}
          className={`mt-3 flex cursor-pointer flex-col items-center justify-center gap-2 border-2 border-dashed px-6 py-8 text-center transition-colors peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-navy ${over ? "border-navy bg-navy/[0.04]" : error ? "border-red bg-red/[0.03]" : "border-line bg-warm/40 hover:border-navy/50"}`}>
          <span className="grid h-12 w-12 place-items-center rounded-full bg-navy text-white"><Upload aria-hidden className="h-5 w-5" /></span>
          <span className="font-semibold text-navy">{t("form.pay.receipt.choose")}</span>
          <span className="text-sm text-slate">{t("form.pay.receipt.drop")}</span>
        </label>
      )}
      {error && <ErrorMsg id="p-receipt-err">{t(`form.errors.${error}`)}</ErrorMsg>}
    </div>
  );
}

function Req() {
  return <span aria-hidden className="ml-1 text-red">*</span>;
}

function ErrorMsg({ id, children }: { id: string; children: ReactNode }) {
  return <p id={id} className="mt-2 text-sm font-semibold text-red-deep">{children}</p>;
}
