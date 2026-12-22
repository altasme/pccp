import * as Dialog from "@radix-ui/react-dialog";
import { AlertTriangle, CheckCircle2, Info, Loader2, X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";

/* ---------- Buttons ---------- */
type Variant = "primary" | "navy" | "secondary" | "ghost" | "danger" | "danger-ghost";
const VARIANT: Record<Variant, string> = {
  primary: "bg-red text-white hover:bg-red-deep shadow-sm shadow-red/20",
  navy: "bg-navy text-white hover:bg-navy-deep",
  secondary: "bg-white text-navy border border-line hover:border-navy/40 hover:bg-warm",
  ghost: "text-navy hover:bg-navy/[0.06]",
  danger: "bg-red text-white hover:bg-red-deep",
  "danger-ghost": "text-red-deep hover:bg-bad-soft",
};
export function Button({ variant = "secondary", size = "md", busy, icon, children, className = "", ...rest }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "sm" | "md" | "lg"; busy?: boolean; icon?: ReactNode }) {
  const sz = size === "sm" ? "h-8 px-3 text-[0.8125rem] gap-1.5" : size === "lg" ? "h-12 px-6 text-base gap-2.5" : "h-10 px-4 text-sm gap-2";
  return (
    <button
      type="button"
      {...rest}
      disabled={rest.disabled || busy}
      className={`inline-flex flex-none items-center justify-center whitespace-nowrap rounded-lg font-semibold transition-colors duration-150 disabled:opacity-55 ${sz} ${VARIANT[variant]} ${className}`}
    >
      {busy ? <Loader2 size={16} className="spin" aria-hidden /> : icon}
      {children}
    </button>
  );
}

/* ---------- Fields ---------- */
export function Field({ label, hint, error, children, htmlFor, aside }: { label: ReactNode; hint?: ReactNode; error?: string | null; children: ReactNode; htmlFor?: string; aside?: ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={htmlFor} className="text-[0.8125rem] font-semibold text-navy">{label}</label>
        {aside}
      </div>
      {children}
      {error ? <p className="text-[0.8125rem] font-medium text-red-deep" role="alert">{error}</p> : hint ? <p className="text-[0.8125rem] text-mute">{hint}</p> : null}
    </div>
  );
}

/** A textarea that grows with its text. */
export function AutoText({ value, onChange, minRows = 1, className = "", ...rest }:
  Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "onChange" | "value"> & { value: string; onChange: (v: string) => void; minRows?: number }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [value]);
  return <textarea ref={ref} rows={minRows} value={value} onChange={(e) => onChange(e.target.value)} className={`input ${className}`} {...rest} />;
}

/* ---------- Badges ---------- */
type Tone = "neutral" | "ok" | "warn" | "info" | "bad" | "navy";
const TONE: Record<Tone, string> = {
  neutral: "bg-warm text-slate ring-line", ok: "bg-ok-soft text-ok ring-ok/20", warn: "bg-warn-soft text-warn ring-warn/20",
  info: "bg-info-soft text-info ring-info/20", bad: "bg-bad-soft text-red-deep ring-red/20", navy: "bg-navy text-white ring-navy",
};
export function Badge({ tone = "neutral", children, dot }: { tone?: Tone; children: ReactNode; dot?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${TONE[tone]}`}>
      {dot && <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

/* ---------- Layout bits ---------- */
export function PageHeader({ title, description, actions }: { title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[1.75rem] font-extrabold tracking-[-0.03em]">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-slate">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Empty({ icon, title, body, action }: { icon: ReactNode; title: string; body?: ReactNode; action?: ReactNode }) {
  return (
    <div className="grid place-items-center px-6 py-16 text-center">
      <div className="grid h-12 w-12 place-items-center rounded-full bg-warm text-navy">{icon}</div>
      <h3 className="mt-4 text-lg">{title}</h3>
      {body && <p className="mt-1 max-w-sm text-slate">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Spinner({ label = "Loading" }: { label?: string }) {
  return (
    <div className="grid place-items-center py-24 text-mute" role="status">
      <Loader2 size={26} className="spin" aria-hidden />
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "warn" | "bad" | "ok"; children: ReactNode }) {
  const Icon = tone === "ok" ? CheckCircle2 : tone === "info" ? Info : AlertTriangle;
  const cls = tone === "ok" ? "bg-ok-soft text-ok" : tone === "warn" ? "bg-warn-soft text-warn" : tone === "bad" ? "bg-bad-soft text-red-deep" : "bg-info-soft text-info";
  return (
    <div className={`flex gap-3 rounded-lg px-4 py-3 text-sm ${cls}`} role={tone === "bad" ? "alert" : undefined}>
      <Icon size={18} className="mt-0.5 flex-none" aria-hidden />
      <div className="min-w-0 text-ink/90">{children}</div>
    </div>
  );
}

/* ---------- Dialog ---------- */
export function Modal({ open, onOpenChange, title, description, children, footer, wide }:
  { open: boolean; onOpenChange: (o: boolean) => void; title: ReactNode; description?: ReactNode; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-navy-deep/45 backdrop-blur-[2px]" />
        <Dialog.Content className={`rise fixed left-1/2 top-1/2 z-50 flex max-h-[min(92vh,56rem)] w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-2xl bg-white shadow-2xl shadow-navy-deep/25 ${wide ? "max-w-5xl" : "max-w-lg"}`}>
          <div className="flex items-start justify-between gap-4 border-b border-line-soft px-6 py-5">
            <div className="min-w-0">
              <Dialog.Title className="font-display text-lg font-bold text-navy">{title}</Dialog.Title>
              {description ? <Dialog.Description className="mt-1 text-sm text-slate">{description}</Dialog.Description> : <Dialog.Description className="sr-only">{typeof title === "string" ? title : "Dialog"}</Dialog.Description>}
            </div>
            <Dialog.Close className="grid h-9 w-9 flex-none place-items-center rounded-lg text-slate hover:bg-warm hover:text-navy" aria-label="Close"><X size={18} /></Dialog.Close>
          </div>
          <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
          {footer && <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line-soft px-6 py-4">{footer}</div>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/* ---------- Confirm ---------- */
type ConfirmOpts = { title: string; body?: ReactNode; confirm?: string; danger?: boolean; typeToConfirm?: string };
const ConfirmCtx = createContext<(o: ConfirmOpts) => Promise<boolean>>(async () => false);
export const useConfirm = () => useContext(ConfirmCtx);
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [opts, setOpts] = useState<ConfirmOpts | null>(null);
  const [typed, setTyped] = useState("");
  const resolver = useRef<((v: boolean) => void) | null>(null);
  const ask = useCallback((o: ConfirmOpts) => new Promise<boolean>((res) => { resolver.current = res; setTyped(""); setOpts(o); }), []);
  const done = (v: boolean) => { resolver.current?.(v); resolver.current = null; setOpts(null); };
  const id = useId();
  const blocked = Boolean(opts?.typeToConfirm && typed.trim() !== opts.typeToConfirm);
  return (
    <ConfirmCtx.Provider value={ask}>
      {children}
      <Modal open={Boolean(opts)} onOpenChange={(o) => !o && done(false)} title={opts?.title ?? ""}
        footer={<><Button onClick={() => done(false)}>Cancel</Button><Button variant={opts?.danger ? "danger" : "navy"} disabled={blocked} onClick={() => done(true)}>{opts?.confirm ?? "Confirm"}</Button></>}>
        <div className="grid gap-4 text-slate">
          {opts?.body}
          {opts?.typeToConfirm && (
            <Field label={<>Type <span className="font-mono">{opts.typeToConfirm}</span> to confirm</>} htmlFor={id}>
              <input id={id} className="input font-mono" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
            </Field>
          )}
        </div>
      </Modal>
    </ConfirmCtx.Provider>
  );
}

/* ---------- Toasts ---------- */
type Toast = { id: number; tone: "ok" | "bad" | "info"; text: string };
const ToastCtx = createContext<(tone: Toast["tone"], text: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<Toast[]>([]);
  const push = useCallback((tone: Toast["tone"], text: string) => {
    const id = Date.now() + Math.random();
    setList((l) => [...l, { id, tone, text }]);
    window.setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), tone === "bad" ? 7000 : 4000);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed bottom-5 right-5 z-[60] grid w-[min(24rem,calc(100vw-2.5rem))] gap-2" aria-live="polite">
        {list.map((t) => (
          <div key={t.id} className="rise pointer-events-auto flex items-start gap-3 rounded-xl bg-navy-deep px-4 py-3 text-sm text-white shadow-xl shadow-navy-deep/30">
            {t.tone === "ok" ? <CheckCircle2 size={18} className="mt-0.5 flex-none text-[#7fe0b0]" /> : t.tone === "bad" ? <AlertTriangle size={18} className="mt-0.5 flex-none text-[#ff9aaa]" /> : <Info size={18} className="mt-0.5 flex-none text-[#9cc6f5]" />}
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/* ---------- Formatting ---------- */
export const fmtDate = (iso: string | null | undefined, time = false) => {
  if (!iso) return "";
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
  return d.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", ...(time ? { hour: "2-digit", minute: "2-digit" } : {}) });
};
export const fmtRelative = (iso: string | null | undefined) => {
  if (!iso) return "";
  const s = (Date.now() - Date.parse(iso)) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} d ago`;
  return fmtDate(iso);
};
