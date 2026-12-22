import { Check, Eye, EyeOff, KeyRound, Lock, ShieldCheck } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { api, ApiError, type User } from "../api";
import { Button, Field, Notice } from "../ui";

function AuthFrame({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="grid min-h-full lg:grid-cols-[1fr_minmax(28rem,36rem)]">
      <div className="relative hidden overflow-hidden bg-navy-deep lg:block">
        <img src="/assets/hero/slide-1-1672.webp" alt="" className="absolute inset-0 h-full w-full object-cover opacity-45" />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-deep via-navy-deep/70 to-navy-deep/30" />
        <div className="relative flex h-full flex-col justify-end p-14 text-white">
          <p className="font-display text-[2.5rem] font-extrabold leading-[1.1] tracking-[-0.03em]">The website, members and news of the Polish Chamber of Commerce in the Philippines, in one place.</p>
          {aside ?? <p className="mt-5 max-w-lg text-white/75">Edit any page, review membership applications and publish news. Every change goes live with one click.</p>}
        </div>
      </div>
      <main className="flex items-center justify-center bg-white px-6 py-12 sm:px-12">
        <div className="w-full max-w-sm rise">
          <img src="/brand/pccp-logo-320.webp" alt="PCCP" className="mb-10 h-14 w-auto" />
          {children}
        </div>
      </main>
    </div>
  );
}

function PasswordInput({ id, value, onChange, autoComplete, invalid }: { id: string; value: string; onChange: (v: string) => void; autoComplete: string; invalid?: boolean }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input id={id} type={show ? "text" : "password"} className="input !pr-11" value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} aria-invalid={invalid || undefined} required />
      <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md text-mute hover:text-navy" aria-label={show ? "Hide password" : "Show password"}>
        {show ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
}

const LOGIN_ERRORS: Record<string, string> = {
  invalidCredentials: "The username or password is not correct.",
  locked: "Too many wrong attempts. This account is locked for 15 minutes.",
  rateLimited: "Too many attempts from this connection. Please wait 15 minutes and try again.",
};

export function Login({ onLogin }: { onLogin: (u: User) => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr(null);
    try { onLogin((await api<{ user: User }>("login", { method: "POST", json: { username: username.trim(), password } })).user); }
    catch (x) { setErr(x instanceof ApiError ? LOGIN_ERRORS[x.code] ?? "Sign-in failed. Please try again." : "Could not reach the server. Check your connection."); setBusy(false); }
  };
  return (
    <AuthFrame>
      <h1 className="text-[1.75rem] font-extrabold tracking-[-0.03em]">Sign in</h1>
      <p className="mt-1.5 text-slate">PCCP website administration</p>
      <form onSubmit={(e) => void submit(e)} className="mt-8 grid gap-5" noValidate>
        {err && <Notice tone="bad">{err}</Notice>}
        <Field label="Username" htmlFor="u"><input id="u" className="input" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoCapitalize="none" spellCheck={false} required autoFocus /></Field>
        <Field label="Password" htmlFor="p"><PasswordInput id="p" value={password} onChange={setPassword} autoComplete="current-password" /></Field>
        <Button type="submit" variant="navy" size="lg" busy={busy} disabled={!username || !password} icon={<Lock size={16} />}>Sign in</Button>
      </form>
      <p className="mt-10 text-xs leading-relaxed text-mute">For authorized PCCP staff only. Forgot your password? Ask another administrator, or Altaventures, to reset it.</p>
    </AuthFrame>
  );
}

const RULES: { id: string; label: string; test: (p: string, u: string) => boolean }[] = [
  { id: "len", label: "At least 12 characters", test: (p) => p.length >= 12 },
  { id: "mix", label: "Three of: lowercase, uppercase, number, symbol", test: (p) => [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(p)).length >= 3 },
  { id: "user", label: "Does not contain your username", test: (p, u) => Boolean(p) && !p.toLowerCase().includes(u.toLowerCase()) },
];
const CHANGE_ERRORS: Record<string, string> = {
  currentWrong: "The current password is not correct.",
  sameAsCurrent: "Choose a password different from the current one.",
  tooShort: "Use at least 12 characters.", needsVariety: "Mix at least three kinds of characters.", containsUsername: "Do not include your username.",
  tooSimple: "This password is too simple.", tooLong: "Use at most 200 characters.",
};

export function PasswordForm({ user, onDone, submitLabel = "Change password" }: { user: User; onDone: (u: User) => void; submitLabel?: string }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const ok = RULES.every((r) => r.test(next, user.username)) && next === again && current.length > 0 && next !== current;
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!ok) return;
    setBusy(true); setErr(null);
    try { const r = await api<{ user: User }>("password", { method: "POST", json: { current, next } }); setCurrent(""); setNext(""); setAgain(""); onDone(r.user); }
    catch (x) { setErr(x instanceof ApiError ? CHANGE_ERRORS[x.code] ?? "The password could not be changed." : "Could not reach the server."); }
    finally { setBusy(false); }
  };
  return (
    <form onSubmit={(e) => void submit(e)} className="grid gap-5" noValidate>
      {err && <Notice tone="bad">{err}</Notice>}
      <Field label={user.mustChangePassword ? "Temporary password" : "Current password"} htmlFor="cur"><PasswordInput id="cur" value={current} onChange={setCurrent} autoComplete="current-password" /></Field>
      <Field label="New password" htmlFor="new"><PasswordInput id="new" value={next} onChange={setNext} autoComplete="new-password" /></Field>
      <ul className="grid gap-1.5 text-[0.8125rem]" aria-label="Password requirements">
        {RULES.map((r) => {
          const pass = r.test(next, user.username);
          return <li key={r.id} className={`flex items-center gap-2 ${pass ? "text-ok" : "text-mute"}`}><span className={`grid h-4 w-4 place-items-center rounded-full ${pass ? "bg-ok text-white" : "border border-line"}`}>{pass && <Check size={11} strokeWidth={3} />}</span>{r.label}</li>;
        })}
      </ul>
      <Field label="Repeat the new password" htmlFor="again" error={again && next !== again ? "The two passwords do not match." : null}>
        <PasswordInput id="again" value={again} onChange={setAgain} autoComplete="new-password" invalid={Boolean(again && next !== again)} />
      </Field>
      <Button type="submit" variant="navy" size="lg" busy={busy} disabled={!ok} icon={<KeyRound size={16} />}>{submitLabel}</Button>
    </form>
  );
}

export function ForcedPasswordChange({ user, onDone, onLogout }: { user: User; onDone: (u: User) => void; onLogout: () => void }) {
  return (
    <AuthFrame aside={<p className="mt-5 max-w-lg text-white/75">The temporary password was shared to get you started. Replace it with one only you know before you continue.</p>}>
      <span className="mb-5 grid h-11 w-11 place-items-center rounded-xl bg-ok-soft text-ok"><ShieldCheck size={22} /></span>
      <h1 className="text-[1.75rem] font-extrabold tracking-[-0.03em]">Set your own password</h1>
      <p className="mt-1.5 text-slate">Signed in as <strong className="text-ink">{user.username}</strong>. Choose a new password to continue.</p>
      <div className="mt-8"><PasswordForm user={user} onDone={onDone} submitLabel="Save password and continue" /></div>
      <button type="button" onClick={onLogout} className="mt-6 text-sm font-semibold text-slate hover:text-navy">Sign out</button>
    </AuthFrame>
  );
}
