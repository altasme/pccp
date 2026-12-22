import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ArrowLeft, ArrowRight, Check, Copy, Link2, Loader2, Mail, Printer, RotateCcw } from "lucide-react";
import {
  API_PATH, HONEYPOT, MEMBERSHIP_TYPES, PAYMENT_API_PATH, PAYMENT_FIELDS, STATUS_API_PATH, STEP_KEYS, STEPS, TEXT_FIELDS,
  applies, isOptional, normalize, normalizePayment, parsePayFragment, payLink, validate, validatePayment,
  type ErrorCode, type Errors, type FieldName, type PaymentErrors, type PaymentField, type TextField,
} from "../../lib/membership-form";
import { PAYMENT } from "../../content/site";
import { formatMoney } from "../../lib/format";
import { track } from "../../lib/analytics";
import { LLink, useLocale } from "../../lib/locale-context";

type Values = Record<string, string | boolean>;
type PayState = "awaiting" | "reported" | "confirmed" | "refunded";
type Result = { id: string; reference: string; token: string; email: string; paymentStatus?: PayState };
type Status = { kind: "idle" | "sending" } | { kind: "error"; code: string };

const DRAFT_KEY = "pccp-membership-draft";
const RESULT_KEY = "pccp-membership-result";
const LAST = STEPS.length - 1;

const INPUT =
  "block w-full rounded-[6px] border border-[#7A8899] bg-white px-4 py-3 text-base text-ink placeholder:text-slate/70 transition-[border-color,box-shadow] duration-200 hover:border-navy focus:border-navy focus:outline-none focus:ring-[3px] focus:ring-navy/20 aria-[invalid=true]:border-red aria-[invalid=true]:ring-red/15";
const H2 = "font-display text-[clamp(1.7rem,2.8vw,2.35rem)] font-extrabold leading-[1.08] tracking-[-0.03em] text-navy outline-none";
const LEGEND = "font-display text-lg font-extrabold tracking-[-0.01em] text-navy";

/** The submitted application is kept on this device (localStorage) so the applicant can come back and pay later;
 *  the personal payment link (payLink) reopens it on any device. The unsent draft stays in the tab only. */
const device = {
  get<T>(k: string): T | null { try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : null; } catch { return null; } },
  set(k: string, v: unknown) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage may be blocked */ } },
  del(k: string) { try { localStorage.removeItem(k); } catch { /* ignore */ } },
};
async function fetchStatus(id: string, token: string): Promise<{ ok: true; reference: string; paymentStatus: PayState; email: string } | { ok: false; error: string }> {
  try {
    const res = await fetch(STATUS_API_PATH, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, token }) });
    const body = (await res.json().catch(() => ({}))) as { ok?: boolean; reference?: string; paymentStatus?: PayState; email?: string; error?: string };
    if (res.ok && body.ok && body.reference) return { ok: true, reference: body.reference, paymentStatus: body.paymentStatus ?? "awaiting", email: body.email ?? "" };
    return { ok: false, error: body.error === "forbidden" ? "payLink" : "unavailable" };
  } catch { return { ok: false, error: "network" }; }
}

const session = {
  get<T>(k: string): T | null { try { const v = sessionStorage.getItem(k); return v ? (JSON.parse(v) as T) : null; } catch { return null; } },
  set(k: string, v: unknown) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* storage may be blocked */ } },
  del(k: string) { try { sessionStorage.removeItem(k); } catch { /* ignore */ } },
};

/** Membership application in four steps, then a payment screen. Rendered in full on the server, where it works
 *  without JavaScript as one long form that posts to the Worker; once hydrated it becomes the step-by-step form. */
export function MembershipForm({ emailHref, email }: { emailHref?: string | null; email?: string | null }) {
  const { t } = useTranslation("membership");
  const locale = useLocale();
  const [enhanced, setEnhanced] = useState(false);
  const [step, setStep] = useState(0);
  const [reached, setReached] = useState(0);
  const [values, setValues] = useState<Values>({});
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [result, setResult] = useState<Result | null>(null);
  const [showRep, setShowRep] = useState(false);
  const [opening, setOpening] = useState(false);
  const [startedAt, setStartedAt] = useState("");
  const top = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);

  const type = typeof values.membershipType === "string" ? values.membershipType : "";
  const fee = formatMoney(PAYMENT.feeCentavos, PAYMENT.currency, locale);

  useEffect(() => {
    setEnhanced(true);
    setStartedAt(String(Date.now()));
    // Pay later: a personal payment link reopens the saved application on any device.
    const link = parsePayFragment(window.location.hash);
    if (link) {
      history.replaceState(null, "", window.location.pathname + window.location.search);
      setOpening(true);
      void fetchStatus(link.id, link.token).then((r) => {
        setOpening(false);
        if (r.ok) {
          const res: Result = { id: link.id, token: link.token, reference: r.reference, email: r.email, paymentStatus: r.paymentStatus };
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
        if (r.ok) { const n = { ...done, paymentStatus: r.paymentStatus }; device.set(RESULT_KEY, n); setResult(n); }
        else if (r.error === "payLink") { device.del(RESULT_KEY); session.del(RESULT_KEY); setResult(null); }
      });
      return;
    }
    const draft = session.get<{ values: Values; step: number; reached: number }>(DRAFT_KEY);
    if (draft) {
      setValues(draft.values);
      setStep(Math.min(draft.step, LAST));
      setReached(Math.min(draft.reached, LAST));
      setShowRep(["repName", "repPosition", "repEmail", "repPhone"].some((k) => draft.values[k]));
    }
    const q = new URLSearchParams(window.location.search);
    if (q.get("error")) setStatus({ kind: "error", code: q.get("error") || "unavailable" });
  }, []);

  useEffect(() => {
    if (!enhanced || result) return;
    const id = setTimeout(() => session.set(DRAFT_KEY, { values, step, reached }), 300);
    return () => clearTimeout(id);
  }, [values, step, reached, enhanced, result]);

  const set = (name: string, v: string | boolean) => {
    setValues((s) => ({ ...s, [name]: v }));
    if (errors[name as FieldName]) setErrors((e) => { const n = { ...e }; delete n[name as FieldName]; return n; });
  };

  const scrollTop = () =>
    requestAnimationFrame(() => {
      top.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
      top.current?.querySelector<HTMLElement>("[data-step-heading]:not([hidden] *)")?.focus({ preventScroll: true });
    });

  const goTo = (n: number) => { setStep(n); setReached((r) => Math.max(r, n)); setErrors({}); scrollTop(); };

  const showErrors = (e: Errors) => {
    setErrors(e);
    const first = Object.keys(e)[0];
    requestAnimationFrame(() => {
      summaryRef.current?.scrollIntoView({ block: "center" });
      formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus({ preventScroll: true });
    });
  };

  const next = () => {
    const e = validate(normalize(values), STEPS[step]);
    if (Object.keys(e).length) { showErrors(e); return; }
    track("membership_form_step", { step: STEP_KEYS[step + 1] });
    goTo(step + 1);
  };

  const submit = async (ev: React.FormEvent) => {
    if (!enhanced) return; // native POST to the Worker
    ev.preventDefault();
    if (step < LAST) { next(); return; }
    const all = validate(normalize(values));
    if (Object.keys(all).length) {
      const firstStep = STEPS.findIndex((fs) => fs.some((f) => all[f]));
      if (firstStep !== step) setStep(firstStep);
      showErrors(all);
      return;
    }
    setStatus({ kind: "sending" });
    try {
      const res = await fetch(API_PATH, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, locale, startedAt, [HONEYPOT]: (formRef.current?.elements.namedItem(HONEYPOT) as HTMLInputElement | null)?.value || "" }),
      });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; id?: string; reference?: string; token?: string; error?: string; errors?: Errors };
      if (res.ok && body.ok && body.id && body.reference) {
        track("membership_form_submit", { type });
        const r: Result = { id: body.id, reference: body.reference, token: body.token || "", email: String(values.email || ""), paymentStatus: "awaiting" };
        session.del(DRAFT_KEY);
        device.set(RESULT_KEY, r);
        setResult(r);
        setStatus({ kind: "idle" });
        requestAnimationFrame(() => { top.current?.scrollIntoView({ block: "start" }); top.current?.querySelector<HTMLElement>("[data-pay-heading]")?.focus({ preventScroll: true }); });
        return;
      }
      if (body.errors && Object.keys(body.errors).length) {
        const firstStep = STEPS.findIndex((fs) => fs.some((f) => body.errors![f]));
        if (firstStep >= 0) setStep(firstStep);
        setStatus({ kind: "idle" });
        showErrors(body.errors);
        return;
      }
      setStatus({ kind: "error", code: body.error === "rateLimited" ? "rateLimited" : "unavailable" });
    } catch {
      setStatus({ kind: "error", code: "network" });
    }
  };

  const errText = (f: FieldName, code: ErrorCode) =>
    code === "required"
      ? t(f === "membershipType" ? "form.errors.requiredType" : f in TEXT_FIELDS ? "form.errors.required" : "form.errors.requiredCheck")
      : t(`form.errors.${code}`);
  const label = (f: string) => t(`form.fields.${f}_${type}`, { defaultValue: t(`form.fields.${f}`) });
  const hintOf = (f: string) => t(`form.hints.${f}_${type}`, { defaultValue: t(`form.hints.${f}`, { defaultValue: "" }) });
  const visible = (n: number) => !enhanced || step === n;
  const errorCount = Object.keys(errors).length;
  const repApplies = applies("repName", type);

  // ---- layout --------------------------------------------------------------------------------------------------
  const rail = (
    <aside className="lg:sticky lg:top-28 lg:self-start">
      {enhanced && (
        <ol className="hidden border-t-2 border-navy lg:block" aria-label={t("form.title")}>
          {[...STEP_KEYS, "payment" as const].map((k, i) => {
            const current = result ? i === STEP_KEYS.length : i === step;
            const done = result ? i < STEP_KEYS.length : i < step || (i <= reached && i !== step);
            const canGo = !result && i <= reached && i !== step && i < STEP_KEYS.length;
            const inner = (
              <>
                <span
                  className={`flex h-8 w-8 flex-none items-center justify-center rounded-full text-sm font-bold tabular-nums transition-colors duration-300 ${
                    current ? "bg-red text-white" : done ? "bg-navy text-white" : "border border-[#B9C3CF] text-slate"
                  }`}
                >
                  {done && !current ? <Check aria-hidden className="h-4 w-4" /> : i + 1}
                </span>
                <span className={`text-[0.975rem] font-semibold ${current ? "text-navy" : done ? "text-navy" : "text-slate"}`}>{t(`form.steps.${k}`)}</span>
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
        {enhanced && !result && <p className="mt-3 text-sm text-slate">{t("form.draftSaved")}</p>}
        {emailHref && !result && (
          <p className="mt-6 border-t border-line pt-5 text-sm text-slate">
            <span className="font-semibold text-navy">{t("form.alt.title")}</span> {t("form.alt.body")}{" "}
            <a href={emailHref} className="whitespace-nowrap font-semibold text-navy underline underline-offset-4 hover:text-red">{email}</a>
          </p>
        )}
      </div>
    </aside>
  );

  const mobileProgress = enhanced && (
    <div className="mb-6 lg:hidden">
      <p className="flex items-baseline justify-between gap-4 text-sm">
        <span className="font-semibold text-navy">{t(`form.steps.${result ? "payment" : STEP_KEYS[step]}`)}</span>
        <span className="tabular-nums text-slate">{t("form.stepOf", { n: (result ? STEP_KEYS.length : step) + 1, total: STEP_KEYS.length + 1 })}</span>
      </p>
      <span className="mt-2 block h-1 overflow-hidden rounded-full bg-line">
        <span className="block h-full rounded-full bg-navy transition-[width] duration-500" style={{ width: `${(((result ? STEP_KEYS.length : step) + 1) / (STEP_KEYS.length + 1)) * 100}%` }} />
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
        <div className="min-w-0">{mobileProgress}<Payment result={result} fee={fee} onReported={() => { const n: Result = { ...result, paymentStatus: "reported" }; device.set(RESULT_KEY, n); setResult(n); }}
          onNew={() => { device.del(RESULT_KEY); session.del(RESULT_KEY); session.del(DRAFT_KEY); setResult(null); setValues({}); setStep(0); setReached(0); setStartedAt(String(Date.now())); scrollTop(); }} /></div>
      </div>
    );
  }

  return (
    <div ref={top} id="application" className="grid scroll-mt-28 gap-10 lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] lg:gap-14">
      {rail}
      <div className="min-w-0">
        {mobileProgress}
        <form ref={formRef} action={API_PATH} method="post" noValidate={enhanced} onSubmit={submit} className="bg-white p-6 sm:p-10 lg:p-12">
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="startedAt" value={startedAt} />
          <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label>Fax<input type="text" name={HONEYPOT} tabIndex={-1} autoComplete="off" defaultValue="" /></label>
          </div>

          {!enhanced && <NoJsMessages fee={fee} />}
          {status.kind === "error" && (
            <div role="alert" className="mb-8 bg-red/[0.07] px-5 py-4 text-[0.975rem] text-red-deep">
              {t(`form.errors.${status.code}`, { defaultValue: t("form.errors.unavailable") })}
              {emailHref && <> <a href={emailHref} className="font-semibold underline underline-offset-4">{t("form.alt.title")}</a></>}
            </div>
          )}
          <div ref={summaryRef} aria-live="assertive">
            {errorCount > 0 && <p className="mb-8 bg-red/[0.07] px-5 py-4 font-semibold text-red-deep">{t("form.errors.summary", { count: errorCount })}</p>}
          </div>

          {/* 1. Membership */}
          <div hidden={!visible(0)}>
            {stepHeading(0)}
            <div className="mt-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-2 border-y border-line py-6">
              <div>
                <p className="text-sm font-semibold text-slate">{t("form.fee.label")}</p>
                <p className="mt-1 font-display text-[clamp(2rem,3.4vw,2.75rem)] font-extrabold leading-none tracking-[-0.02em] tabular-nums text-navy">{fee}</p>
              </div>
              <p className="text-[0.95rem] text-slate">{t("form.fee.note")}</p>
            </div>
            <fieldset className="mt-8" aria-describedby={errors.membershipType ? "err-membershipType" : undefined}>
              <legend className={LEGEND}>{t("form.type.legend")}<Req /></legend>
              <div className="mt-4 grid gap-3 md:grid-cols-3">
                {MEMBERSHIP_TYPES.map((ty) => (
                  <label
                    key={ty}
                    className="group relative flex min-h-[9.5rem] cursor-pointer flex-col rounded-[6px] border border-[#7A8899] bg-white p-5 transition-[border-color,box-shadow,background-color] duration-200 hover:border-navy has-[:checked]:border-navy has-[:checked]:bg-navy has-[:checked]:text-white has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-navy/30 has-[:focus-visible]:ring-offset-2"
                  >
                    <input
                      type="radio" name="membershipType" value={ty} required className="sr-only"
                      checked={values.membershipType === ty} onChange={() => set("membershipType", ty)}
                      aria-invalid={errors.membershipType ? true : undefined}
                    />
                    <span aria-hidden className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#7A8899] transition-colors group-has-[:checked]:border-white">
                      <span className="h-2.5 w-2.5 scale-0 rounded-full bg-white transition-transform duration-200 group-has-[:checked]:scale-100" />
                    </span>
                    <span className="mt-auto pt-6 font-display text-[1.2rem] font-extrabold leading-tight tracking-[-0.01em] text-navy group-has-[:checked]:text-white">{t(`form.type.${ty}.name`)}</span>
                    <span className="mt-1.5 text-[0.925rem] leading-snug text-slate group-has-[:checked]:text-white/85">{t(`form.type.${ty}.body`)}</span>
                  </label>
                ))}
              </div>
              {errors.membershipType && <ErrorMsg id="err-membershipType">{errText("membershipType", errors.membershipType)}</ErrorMsg>}
            </fieldset>
          </div>

          {/* 2. Details */}
          <div hidden={!visible(1)} className={enhanced ? "" : "mt-16"}>
            {stepHeading(1)}
            <fieldset className="mt-8">
              <legend className={LEGEND}>{t("form.group.you")}</legend>
              <div className="mt-5 grid gap-x-6 gap-y-6 md:grid-cols-2">
                {text("fullName", { auto: "name" })}
                {text("position", { auto: "organization-title" })}
                {text("email", { type: "email", auto: "email" })}
                {text("phone", { type: "tel", auto: "tel" })}
              </div>
            </fieldset>
            <fieldset className="mt-12">
              <legend className={LEGEND}>{t(`form.group.org.${type || "corporate"}`)}</legend>
              <div className="mt-5 grid gap-x-6 gap-y-6 md:grid-cols-2">
                {text("organization", { auto: "organization", className: "md:col-span-2" })}
                {text("registrationNumber")}
                {text("tin")}
                {text("industry")}
                {text("website", { type: "url", auto: "url" })}
                {text("address", { auto: "street-address", long: true, rows: 3, className: "md:col-span-2", counter: false })}
              </div>
            </fieldset>
            {(repApplies || !enhanced) && (
              <fieldset className="mt-12">
                <legend className={LEGEND}>{t("form.rep.legend")} <span className="ml-1 text-sm font-medium text-slate">({t("form.optional")})</span></legend>
                {enhanced ? (
                  <label className="mt-4 flex cursor-pointer items-start gap-4">
                    <input type="checkbox" checked={showRep} onChange={(e) => setShowRep(e.target.checked)} className="mt-0.5 h-6 w-6 flex-none cursor-pointer accent-[var(--color-navy)]" />
                    <span className="text-[1.0125rem] leading-relaxed text-ink">{t("form.rep.hint")}</span>
                  </label>
                ) : <p className="mt-2 text-[0.95rem] text-slate">{t("form.rep.hint")}</p>}
                {(showRep || !enhanced) && (
                  <div className="mt-6 grid gap-x-6 gap-y-6 md:grid-cols-2">
                    {text("repName", { auto: "off" })}
                    {text("repPosition")}
                    {text("repEmail", { type: "email", auto: "off" })}
                    {text("repPhone", { type: "tel", auto: "off" })}
                  </div>
                )}
              </fieldset>
            )}
          </div>

          {/* 3. Motivation */}
          <div hidden={!visible(2)} className={enhanced ? "" : "mt-16"}>
            {stepHeading(2)}
            <div className="mt-8 grid gap-y-9">
              {text("connection", { long: true, rows: 5 })}
              {text("expectations", { long: true, rows: 5 })}
              {text("contribution", { long: true, rows: 5 })}
            </div>
          </div>

          {/* 4. Review */}
          <div hidden={!visible(3)} className={enhanced ? "" : "mt-16"}>
            {stepHeading(3)}
            {enhanced && review()}
            <fieldset className="mt-10">
              <legend className={LEGEND}>{t("form.review.confirm")}</legend>
              {check("feesCommitment")}
              {check("declaration")}
              {check("privacyConsent", <>{" "}<LLink to="privacy" target="_blank" className="font-semibold text-navy underline underline-offset-4 hover:text-red">{t("form.privacyLink")}</LLink>.</>)}
            </fieldset>
          </div>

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
    return (
      <div>
        <h2 data-step-heading tabIndex={-1} className={H2}>
          {enhanced ? <span className="sr-only">{t("form.stepOf", { n: n + 1, total: STEP_KEYS.length + 1 })}: </span> : <span className="mr-3 tabular-nums text-red">{String(n + 1).padStart(2, "0")}</span>}
          {t(`form.steps.${STEP_KEYS[n]}`)}
        </h2>
        <p className="mt-3 max-w-2xl text-[1.0125rem] text-slate">{t(`form.stepLede.${STEP_KEYS[n]}`)}</p>
      </div>
    );
  }

  function text(f: TextField, o: { type?: string; auto?: string; long?: boolean; rows?: number; className?: string; counter?: boolean } = {}) {
    if (enhanced && !applies(f, type)) return null;
    const rule = TEXT_FIELDS[f];
    const optional = isOptional(f, type);
    const hint = hintOf(f);
    const id = `f-${f}`;
    const v = String(values[f] ?? "");
    const describedBy = [hint ? `${id}-hint` : "", errors[f] ? `${id}-err` : ""].filter(Boolean).join(" ") || undefined;
    const common = {
      id, name: f, required: !optional, maxLength: rule.max, autoComplete: o.auto ?? "off", value: v,
      onChange: (e: { target: { value: string } }) => set(f, e.target.value),
      "aria-invalid": errors[f] ? true : undefined, "aria-describedby": describedBy,
    };
    const showCount = o.long && o.counter !== false;
    return (
      <div key={f} className={`min-w-0 ${o.className ?? ""}`}>
        <label htmlFor={id} className={`block font-semibold text-ink ${o.long && showCount ? "text-[1.05rem] leading-snug" : "text-[0.95rem]"}`}>
          {label(f)}{optional ? <span className="ml-2 text-sm font-medium text-slate">({t("form.optional")})</span> : <Req />}
        </label>
        {o.long && hint && <p id={`${id}-hint`} className="mt-1 text-sm text-slate">{hint}</p>}
        <div className="mt-2">
          {o.long ? <textarea {...common} rows={o.rows ?? 4} className={`${INPUT} resize-y leading-relaxed`} /> : <input {...common} type={o.type ?? "text"} className={`${INPUT} min-h-[3rem]`} />}
        </div>
        {!o.long && hint && <p id={`${id}-hint`} className="mt-1.5 text-sm text-slate">{hint}</p>}
        <div className="flex items-start justify-between gap-4">
          {errors[f] ? <ErrorMsg id={`${id}-err`}>{errText(f, errors[f]!)}</ErrorMsg> : <span />}
          {showCount && enhanced && (
            <span className={`mt-2 flex-none text-xs tabular-nums ${v.length > rule.max * 0.9 ? "text-red-deep" : "text-slate"}`}>{t("form.chars", { n: v.length.toLocaleString(), max: rule.max.toLocaleString() })}</span>
          )}
        </div>
      </div>
    );
  }

  function check(f: "feesCommitment" | "declaration" | "privacyConsent", extra?: ReactNode) {
    const id = `f-${f}`;
    return (
      <div className="mt-5">
        <div className="flex items-start gap-4">
          <input
            id={id} type="checkbox" name={f} value="on" required checked={values[f] === true}
            onChange={(e) => set(f, e.target.checked)} aria-invalid={errors[f] ? true : undefined} aria-describedby={errors[f] ? `${id}-err` : undefined}
            className="mt-0.5 h-6 w-6 flex-none cursor-pointer accent-[var(--color-navy)]"
          />
          <label htmlFor={id} className="cursor-pointer text-[1.0125rem] leading-relaxed text-ink">{t(`form.fields.${f}`)}{extra}<Req /></label>
        </div>
        {errors[f] && <div className="ml-10"><ErrorMsg id={`${id}-err`}>{errText(f, errors[f]!)}</ErrorMsg></div>}
      </div>
    );
  }

  function review() {
    const row = (f: TextField) => {
      if (!applies(f, type)) return null;
      const v = String(values[f] ?? "").trim();
      if (!v && f.startsWith("rep")) return null;
      return (
        <div key={f} className="grid gap-1 py-3 sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)] sm:gap-6">
          <dt className="text-sm text-slate">{f.startsWith("rep") ? `${t("form.rep.legend")}: ${label(f).toLowerCase()}` : label(f)}</dt>
          <dd className={`min-w-0 whitespace-pre-line break-words text-[0.975rem] ${v ? "text-ink" : "italic text-slate"}`}>{v || t("form.review.empty")}</dd>
        </div>
      );
    };
    const group = (title: string, to: number, fields: TextField[], lead?: ReactNode) => (
      <section className="border-t border-line pt-5">
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="text-base font-bold text-navy">{title}</h3>
          <button type="button" onClick={() => goTo(to)} className="text-sm font-semibold text-navy underline underline-offset-4 hover:text-red">
            {t("form.review.edit")}<span className="sr-only">: {title}</span>
          </button>
        </div>
        <dl className="mt-2 divide-y divide-line/70">{lead}{fields.map(row)}</dl>
      </section>
    );
    return (
      <div className="mt-8 space-y-8">
        {group(t("form.steps.membership"), 0, [], (
          <div className="grid gap-1 py-3 sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)] sm:gap-6">
            <dt className="text-sm text-slate">{t("form.type.legend")}</dt>
            <dd className="text-[0.975rem] font-semibold text-ink">{type ? t(`form.type.${type}.name`) : t("form.review.empty")} <span className="font-normal text-slate">· {fee}</span></dd>
          </div>
        ))}
        {group(t("form.steps.details"), 1, ["fullName", "position", "email", "phone", "organization", "registrationNumber", "tin", "industry", "address", "website", "repName", "repPosition", "repEmail", "repPhone"])}
        {group(t("form.steps.motivation"), 2, ["connection", "expectations", "contribution"])}
      </div>
    );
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
  const [vals, setVals] = useState<Record<PaymentField, string>>({ paidOn: "", bankReference: "", payerName: "" });
  const [errs, setErrs] = useState<PaymentErrors>({});
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [err, setErr] = useState("unavailable");
  const b = PAYMENT.bank;

  const report = async (e: React.FormEvent) => {
    e.preventDefault();
    const p = normalizePayment(vals);
    const v = validatePayment(p);
    if (Object.keys(v).length) { setErrs(v); return; }
    setErrs({});
    setState("sending");
    try {
      const res = await fetch(PAYMENT_API_PATH, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...p, id: result.id, token: result.token }) });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; errors?: PaymentErrors };
      if (res.ok && body.ok) { setState("done"); onReported(); track("membership_payment_report"); return; }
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
        ) : state === "done" || (reported && state === "idle" && !vals.paidOn) ? (
          <p role="status" className="mt-4 flex items-start gap-3 text-[1.0125rem] text-ink">
            <Check aria-hidden className="mt-1 h-5 w-5 flex-none text-navy" />{t("form.pay.report.done", { ref: result.reference })}
          </p>
        ) : (
          <form onSubmit={report} noValidate className="mt-2">
            <p className="max-w-2xl text-[1.0125rem] text-slate">{t("form.pay.report.lede")}</p>
            {state === "error" && <p role="alert" className="mt-5 bg-red/[0.07] px-5 py-4 text-red-deep">{t(`form.errors.${err}`)}</p>}
            <div className="mt-6 grid gap-x-6 gap-y-6 md:grid-cols-2">
              {(Object.keys(PAYMENT_FIELDS) as PaymentField[]).map((f) => {
                const id = `p-${f}`;
                const optional = f === "payerName";
                const hint = t(`form.pay.hints.${f}`, { defaultValue: "" });
                const desc = [hint ? `${id}-hint` : "", errs[f] ? `${id}-err` : ""].filter(Boolean).join(" ") || undefined;
                return (
                  <div key={f} className={`min-w-0 ${f === "payerName" ? "md:col-span-2" : ""}`}>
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
              {!link && <p className="max-w-md text-sm text-slate">{t("form.pay.later")}</p>}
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

function Req() {
  return <span aria-hidden className="ml-1 text-red">*</span>;
}

function ErrorMsg({ id, children }: { id: string; children: ReactNode }) {
  return <p id={id} className="mt-2 text-sm font-semibold text-red-deep">{children}</p>;
}
