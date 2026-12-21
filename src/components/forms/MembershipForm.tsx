import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import {
  API_PATH, HONEYPOT, STEPS, TEXT_FIELDS, normalize, validate,
  type ErrorCode, type Errors, type FieldName, type TextField,
} from "../../lib/membership-form";
import { track } from "../../lib/analytics";
import { LLink, useLocale } from "../../lib/locale-context";

type Values = Record<string, string | boolean>;
type Status = { kind: "idle" | "sending" } | { kind: "sent"; id?: string } | { kind: "error"; code: string };

const INPUT =
  "block w-full rounded-[6px] border border-[#7A8899] bg-white px-4 py-3 text-base text-ink placeholder:text-slate/70 transition-[border-color,box-shadow] duration-200 hover:border-navy focus:border-navy focus:outline-none focus:ring-[3px] focus:ring-navy/20 aria-[invalid=true]:border-red aria-[invalid=true]:ring-red/15";

/** Membership application. Renders every step as one long form on the server (works without JavaScript and posts to
 *  the Worker, which redirects back); once hydrated it becomes a three-step form with inline validation. */
export function MembershipForm({ emailHref }: { emailHref?: string | null }) {
  const { t } = useTranslation("membership");
  const locale = useLocale();
  const [enhanced, setEnhanced] = useState(false);
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<Values>({});
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [startedAt, setStartedAt] = useState("");
  const top = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setEnhanced(true);
    setStartedAt(String(Date.now()));
    const q = new URLSearchParams(window.location.search);
    if (q.get("sent") === "1") setStatus({ kind: "sent" });
    else if (q.get("error")) setStatus({ kind: "error", code: q.get("error") || "unavailable" });
  }, []);

  const set = (name: string, v: string | boolean) => {
    setValues((s) => ({ ...s, [name]: v }));
    if (errors[name as FieldName]) setErrors((e) => { const n = { ...e }; delete n[name as FieldName]; return n; });
  };

  const goTo = (n: number) => {
    setStep(n);
    requestAnimationFrame(() => {
      top.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
      top.current?.querySelectorAll<HTMLElement>("[data-step-heading]")[n]?.focus({ preventScroll: true });
    });
  };

  const showErrors = (e: Errors) => {
    setErrors(e);
    const first = Object.keys(e)[0];
    requestAnimationFrame(() => {
      const el = formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`);
      summaryRef.current?.scrollIntoView({ block: "center" });
      el?.focus({ preventScroll: true });
    });
  };

  const checkStep = (n: number) => {
    const e = validate(normalize(values), STEPS[n]);
    if (Object.keys(e).length) { showErrors(e); return false; }
    setErrors({});
    return true;
  };

  const next = () => {
    if (!checkStep(step)) return;
    track("membership_form_step", { step: String(step + 2) });
    goTo(step + 1);
  };

  const submit = async (ev: React.FormEvent) => {
    if (!enhanced) return; // native POST
    ev.preventDefault();
    if (step < STEPS.length - 1) { next(); return; }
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
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; id?: string; error?: string; errors?: Errors };
      if (res.ok && body.ok) {
        track("membership_form_submit");
        setStatus({ kind: "sent", id: body.id });
        requestAnimationFrame(() => top.current?.scrollIntoView({ block: "start" }));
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

  const visible = (n: number) => !enhanced || step === n;
  const errorCount = Object.keys(errors).length;
  const errText = (f: FieldName, code: ErrorCode) =>
    code === "required" ? t(f in TEXT_FIELDS ? "form.errors.required" : "form.errors.requiredCheck") : t(`form.errors.${code}`);

  if (status.kind === "sent") {
    return (
      <div ref={top} id="application" className="scroll-mt-28 border-t-2 border-navy bg-white p-8 sm:p-12" role="status">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-navy text-white"><Check aria-hidden className="h-7 w-7" /></span>
        <h2 className="mt-8 max-w-xl font-display text-[clamp(1.9rem,3.4vw,2.8rem)] font-extrabold leading-[1.08] tracking-[-0.03em] text-navy">{t("form.success.title")}</h2>
        <p className="mt-5 max-w-xl text-lg text-slate">{t("form.success.body")}</p>
        {status.id && (
          <p className="mt-6 text-sm text-slate">{t("form.success.ref")}: <span className="font-mono text-base font-semibold tracking-wider text-navy">{status.id.slice(0, 8).toUpperCase()}</span></p>
        )}
        <div className="mt-10"><LLink to="membership" className="btn btn-outline">{t("form.success.back")}</LLink></div>
      </div>
    );
  }

  return (
    <div ref={top} id="application" className="scroll-mt-28">
      {enhanced && (
        <ol className="mb-10 grid grid-cols-3 gap-2 sm:gap-4" aria-label={t("form.stepOf", { n: step + 1, total: STEPS.length })}>
          {STEPS.map((_, i) => {
            const state = i < step ? "done" : i === step ? "current" : "todo";
            return (
              <li key={i} aria-current={state === "current" ? "step" : undefined} className="min-w-0">
                <span className={`block h-1 rounded-full transition-colors duration-500 ${state === "todo" ? "bg-line" : "bg-navy"}`} />
                <span className={`mt-3 flex items-baseline gap-2 text-sm ${state === "todo" ? "text-slate" : "text-navy"}`}>
                  <span className={`font-semibold tabular-nums ${state === "current" ? "text-red" : ""}`}>{String(i + 1).padStart(2, "0")}</span>
                  <span className="hidden font-semibold sm:inline">{t(`form.steps.${i}`)}</span>
                </span>
              </li>
            );
          })}
        </ol>
      )}

      <form ref={formRef} action={API_PATH} method="post" noValidate={enhanced} onSubmit={submit} className="bg-white p-6 sm:p-10 lg:p-12">
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="startedAt" value={startedAt} />
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label>Fax<input type="text" name={HONEYPOT} tabIndex={-1} autoComplete="off" defaultValue="" /></label>
        </div>

        {!enhanced && (
          <>
            <div id="application-sent" tabIndex={-1} className="mb-8 hidden bg-navy px-6 py-5 text-white target:block">
              <p className="font-display text-xl font-extrabold">{t("form.success.title")}</p>
              <p className="mt-1 text-white/90">{t("form.success.body")}</p>
            </div>
            <div id="application-error" tabIndex={-1} className="mb-8 hidden bg-red/[0.07] px-5 py-4 text-red-deep target:block">{t("form.errors.unavailable")}</div>
          </>
        )}
        {status.kind === "error" && (
          <div role="alert" className="mb-8 bg-red/[0.07] px-5 py-4 text-[0.975rem] text-red-deep">
            {t(`form.errors.${status.code}`, { defaultValue: t("form.errors.unavailable") })}
            {emailHref && <> <a href={emailHref} className="font-semibold underline underline-offset-4">{t("form.alt.title")}</a></>}
          </div>
        )}
        <div ref={summaryRef} aria-live="assertive">
          {errorCount > 0 && <p className="mb-8 bg-red/[0.07] px-5 py-4 font-semibold text-red-deep">{t("form.errors.summary", { count: errorCount })}</p>}
        </div>

        {/* Step 1 */}
        <div hidden={!visible(0)}>
          {StepHeading(0)}
          <div className="mt-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-3 border-y border-line py-6">
            <div>
              <p className="text-sm font-semibold text-slate">{t("form.fee.label")}</p>
              <p className="mt-1 font-display text-[clamp(1.8rem,3vw,2.4rem)] font-extrabold leading-none tracking-[-0.02em] tabular-nums text-navy">{t("form.fee.amount")}</p>
            </div>
            <p className="max-w-sm text-[0.95rem] text-slate">{t("form.fee.note")}</p>
          </div>

          <fieldset className="mt-10">
            <legend className="text-lg font-bold text-navy">{t("form.applicant.legend")}</legend>
            <div className="mt-5 grid gap-x-6 gap-y-6 md:grid-cols-2">
              {Text({ f: "fullName", auto: "name" })}
              {Text({ f: "email", type: "email", auto: "email" })}
              {Text({ f: "organization", auto: "organization" })}
              {Text({ f: "phone", type: "tel", auto: "tel" })}
              {Text({ f: "registrationNumber" })}
              {Text({ f: "tin" })}
              {Text({ f: "industry" })}
              {Text({ f: "website", type: "url", auto: "url" })}
              {Text({ f: "address", auto: "street-address", long: true, className: "md:col-span-2", rows: 3 })}
            </div>
          </fieldset>
        </div>

        {/* Step 2 */}
        <div hidden={!visible(1)} className={enhanced ? "" : "mt-16"}>
          {StepHeading(1)}
          <fieldset className="mt-8">
            <legend className="text-lg font-bold text-navy">{t("form.rep.legend")} <span className="ml-1 text-sm font-medium text-slate">({t("form.optional")})</span></legend>
            <p className="mt-2 max-w-2xl text-[0.95rem] text-slate">{t("form.rep.hint")}</p>
            <div className="mt-5 grid gap-x-6 gap-y-6 md:grid-cols-2">
              {Text({ f: "repName", auto: "name" })}
              {Text({ f: "repPosition", auto: "organization-title" })}
              {Text({ f: "repEmail", type: "email", auto: "email" })}
              {Text({ f: "repPhone", type: "tel", auto: "tel" })}
            </div>
          </fieldset>
          <fieldset className="mt-12">
            <legend className="text-lg font-bold text-navy">{t("form.why.legend")}</legend>
            <div className="mt-5 grid gap-y-7">
              {Text({ f: "connection", long: true, rows: 5 })}
              {Text({ f: "expectations", long: true, rows: 5 })}
              {Text({ f: "contribution", long: true, rows: 5 })}
            </div>
          </fieldset>
        </div>

        {/* Step 3 */}
        <div hidden={!visible(2)} className={enhanced ? "" : "mt-16"}>
          {StepHeading(2)}
          {enhanced && values.organization && (
            <p className="mt-8 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-y border-line py-5 text-lg text-ink">
              <span>{t("form.summary", { org: String(values.organization) })}</span>
              <button type="button" onClick={() => goTo(0)} className="text-sm font-semibold text-navy underline underline-offset-4 hover:text-red">{t("form.summaryEdit")}</button>
            </p>
          )}
          <fieldset className="mt-10">
            <legend className="text-lg font-bold text-navy">{t("form.fees.legend")}</legend>
            <p className="mt-2 max-w-2xl text-[0.95rem] text-slate">{t("form.fees.body")}</p>
            {Check2("feesCommitment")}
          </fieldset>
          <fieldset className="mt-10">
            <legend className="text-lg font-bold text-navy">{t("form.declare.legend")}</legend>
            {Check2("declaration")}
            {Check2("privacyConsent", <>{" "}<LLink to="privacy" target="_blank" className="font-semibold text-navy underline underline-offset-4 hover:text-red">{t("form.privacyLink")}</LLink>.</>)}
          </fieldset>
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-8">
          {enhanced && step > 0 ? (
            <button type="button" onClick={() => goTo(step - 1)} className="btn btn-outline"><ArrowLeft aria-hidden className="h-4 w-4" />{t("form.back")}</button>
          ) : <span className="text-sm text-slate">{t("form.required")}</span>}
          {enhanced && step < STEPS.length - 1 ? (
            <button key="next" type="submit" className="btn btn-primary">{t("form.next")}<ArrowRight aria-hidden className="arrow h-4 w-4" /></button>
          ) : (
            <button key="submit" type="submit" disabled={status.kind === "sending"} className="btn btn-red disabled:cursor-wait disabled:opacity-80">
              {status.kind === "sending" ? <><Loader2 aria-hidden className="h-4 w-4 animate-spin" />{t("form.sending")}</> : <>{t("form.submit")}<ArrowRight aria-hidden className="arrow h-4 w-4" /></>}
            </button>
          )}
        </div>
      </form>
    </div>
  );

  function StepHeading(n: number) {
    const on = enhanced;
    return (
      <h2 data-step-heading tabIndex={-1} className="font-display text-[clamp(1.6rem,2.6vw,2.2rem)] font-extrabold leading-tight tracking-[-0.03em] text-navy outline-none">
        {on && <span className="sr-only">{t("form.stepOf", { n: n + 1, total: STEPS.length })}: </span>}
        {!on && <span className="mr-3 tabular-nums text-red">{String(n + 1).padStart(2, "0")}</span>}
        {t(`form.steps.${n}`)}
      </h2>
    );
  }

  function Text({ f, type = "text", auto, long, rows, className = "" }: { f: TextField; type?: string; auto?: string; long?: boolean; rows?: number; className?: string }) {
    const rule = TEXT_FIELDS[f];
    const optional = "optional" in rule && rule.optional;
    const hintKey = `form.hints.${f}`;
    const hint = t(hintKey, { defaultValue: "" });
    const id = `f-${f}`;
    const describedBy = [hint ? `${id}-hint` : "", errors[f] ? `${id}-err` : ""].filter(Boolean).join(" ") || undefined;
    const common = {
      id, name: f, required: !optional, maxLength: rule.max, autoComplete: auto ?? "off",
      value: String(values[f] ?? ""), onChange: (e: { target: { value: string } }) => set(f, e.target.value),
      "aria-invalid": errors[f] ? true : undefined, "aria-describedby": describedBy, className: INPUT,
    };
    return (
      <div className={`min-w-0 ${className}`}>
        <label htmlFor={id} className="block text-[0.95rem] font-semibold text-ink">
          {t(`form.fields.${f}`)}{optional ? <span className="ml-2 text-sm font-medium text-slate">({t("form.optional")})</span> : <Req />}
        </label>
        {long && hint && <p id={`${id}-hint`} className="mt-1 text-sm text-slate">{hint}</p>}
        <div className="mt-2">{long ? <textarea {...common} rows={rows ?? 4} className={`${INPUT} resize-y leading-relaxed`} /> : <input {...common} type={type} className={`${INPUT} min-h-[3rem]`} />}</div>
        {!long && hint && <p id={`${id}-hint`} className="mt-1.5 text-sm text-slate">{hint}</p>}
        {errors[f] && <ErrorMsg id={`${id}-err`}>{errText(f, errors[f]!)}</ErrorMsg>}
      </div>
    );
  }

  function Check2(f: "feesCommitment" | "declaration" | "privacyConsent", children?: ReactNode) {
    const id = `f-${f}`;
    return (
      <div className="mt-5">
        <div className="flex items-start gap-4">
          <input
            id={id} type="checkbox" name={f} value="on" required checked={values[f] === true}
            onChange={(e) => set(f, e.target.checked)} aria-invalid={errors[f] ? true : undefined} aria-describedby={errors[f] ? `${id}-err` : undefined}
            className="mt-0.5 h-6 w-6 flex-none cursor-pointer accent-[var(--color-navy)]"
          />
          <label htmlFor={id} className="cursor-pointer text-[1.0125rem] leading-relaxed text-ink">{t(`form.fields.${f}`)}{children}<Req /></label>
        </div>
        {errors[f] && <div className="ml-10"><ErrorMsg id={`${id}-err`}>{errText(f, errors[f]!)}</ErrorMsg></div>}
      </div>
    );
  }
}

function Req() {
  return <span aria-hidden className="ml-1 text-red">*</span>;
}

function ErrorMsg({ id, children }: { id: string; children: ReactNode }) {
  const uid = useId();
  return <p id={id} key={uid} className="mt-2 text-sm font-semibold text-red-deep">{children}</p>;
}
