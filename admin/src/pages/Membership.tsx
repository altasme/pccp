import { ArrowLeft, Building2, ClipboardList, Download, ExternalLink, FileText, Inbox, Mail, Phone, Search, Trash2, User, Users } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, NavLink, useNavigate, useParams, useSearchParams } from "react-router-dom";
import type { Snapshot } from "../../../src/lib/form-schema";
import { api } from "../api";
import { AutoText, Badge, Button, Empty, Notice, PageHeader, Spinner, fmtDate, fmtRelative, useConfirm, useToast } from "../ui";

type Row = {
  id: string; reference: string; created_at: string; status: string; locale: string; membership_type: string; membership_type_label: string | null; full_name: string; email: string; organization: string;
  fee_centavos: number; payment_status: string; payment_reported_at: string | null; payment_date: string | null; payment_confirmed_at: string | null; reviewed_at: string | null;
};
type Detail = Row & { data: Record<string, unknown>; snapshot: Snapshot; form_version: number; form_revision: number; payment_reference: string | null; payment_payer: string | null; receipt: { name: string; type: string; size: number; at: string } | null; notes: string | null; reviewed_by: string | null; status_changed_at: string | null; user_agent: string | null };

export const STATUS: Record<string, { label: string; tone: "info" | "warn" | "ok" | "bad" | "neutral" }> = {
  new: { label: "New", tone: "info" }, in_review: { label: "In review", tone: "warn" }, approved: { label: "Approved", tone: "ok" },
  declined: { label: "Declined", tone: "bad" }, archived: { label: "Archived", tone: "neutral" },
};
export const PAYMENT: Record<string, { label: string; tone: "info" | "warn" | "ok" | "bad" | "neutral" }> = {
  awaiting: { label: "Awaiting payment", tone: "neutral" }, reported: { label: "Payment reported", tone: "warn" }, confirmed: { label: "Paid", tone: "ok" }, refunded: { label: "Refunded", tone: "bad" },
};
export const TYPE: Record<string, string> = { corporate: "Corporate Member", individual: "Individual Member", institutional: "Institutional Partner" };
/** The two parts of Membership: the applications received, and the form applicants fill in. */
export function MembershipTabs({ compact = false }: { compact?: boolean }) {
  const tab = ({ isActive }: { isActive: boolean }) => `inline-flex items-center gap-2 border-b-2 px-1 pb-2.5 text-sm font-semibold no-underline transition-colors ${isActive ? "border-red text-navy" : "border-transparent text-slate hover:text-navy"}`;
  return (
    <nav aria-label="Membership" className={`flex gap-6 ${compact ? "" : "mb-6 border-b border-line-soft"}`}>
      <NavLink to="/membership" end className={tab}><Inbox size={16} />Applications</NavLink>
      <NavLink to="/membership/form" className={tab}><ClipboardList size={16} />Application form</NavLink>
    </nav>
  );
}
const typeLabel = (r: { membership_type: string; membership_type_label: string | null }) => r.membership_type_label || TYPE[r.membership_type] || r.membership_type;
const php = (c: number) => `PHP ${(c / 100).toLocaleString("en-PH")}`;

export function Applications() {
  const [sp, setSp] = useSearchParams();
  const status = sp.get("status") ?? "";
  const payment = sp.get("payment") ?? "";
  const type = sp.get("type") ?? "";
  const [q, setQ] = useState(sp.get("q") ?? "");
  const [data, setData] = useState<{ items: Row[]; total: number; counts: { status: string; n: number }[]; types?: { id: string; label: string | null }[] } | null>(null);
  const [error, setError] = useState(false);
  const nav = useNavigate();

  const load = useCallback(async () => {
    setError(false);
    const p = new URLSearchParams();
    if (status) p.set("status", status);
    if (payment) p.set("payment", payment);
    if (type) p.set("type", type);
    if (sp.get("q")) p.set("q", sp.get("q")!);
    p.set("limit", "200");
    try { setData(await api(`applications?${p}`)); } catch { setError(true); }
  }, [status, payment, type, sp]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    const t = window.setTimeout(() => {
      if ((sp.get("q") ?? "") === q) return;
      const n = new URLSearchParams(sp); if (q) n.set("q", q); else n.delete("q"); setSp(n, { replace: true });
    }, 300);
    return () => window.clearTimeout(t);
  }, [q, sp, setSp]);

  const set = (k: string, v: string) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); setSp(n); };
  const counts = useMemo(() => Object.fromEntries((data?.counts ?? []).map((c) => [c.status, c.n])), [data]);
  const all = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <div className="px-6 py-8 lg:px-10">
      <MembershipTabs />
      <PageHeader title="Membership applications" description="Every application sent through the website, with its payment report. Review, record the Board's decision and confirm payments here."
        actions={<a href="/api/admin/applications/export.csv" className="inline-flex h-10 items-center gap-2 rounded-lg border border-line bg-white px-4 text-sm font-semibold text-navy no-underline hover:bg-warm"><Download size={16} />Export CSV</a>} />

      <div className="scroll-thin mb-4 flex gap-1 overflow-x-auto rounded-xl bg-white p-1 shadow-sm ring-1 ring-line-soft sm:flex-wrap">
        {[["", "All", all], ...Object.entries(STATUS).map(([k, v]) => [k, v.label, counts[k] ?? 0])].map(([k, label, n]) => (
          <button key={String(k)} type="button" onClick={() => set("status", String(k))}
            className={`inline-flex flex-none items-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${status === k ? "bg-navy text-white" : "text-slate hover:bg-warm hover:text-navy"}`}>
            {label}<span className={`rounded-full px-1.5 text-xs ${status === k ? "bg-white/20" : "bg-warm"}`}>{n}</span>
          </button>
        ))}
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-center">
        <label className="relative col-span-2 sm:min-w-[16rem] sm:flex-1">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
          <input className="input !pl-9" placeholder="Search name, email, organization or reference" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search applications" />
        </label>
        <select className="input sm:!w-auto" value={payment} onChange={(e) => set("payment", e.target.value)} aria-label="Payment">
          <option value="">Any payment</option>{Object.entries(PAYMENT).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <select className="input sm:!w-auto" value={type} onChange={(e) => set("type", e.target.value)} aria-label="Membership type">
          <option value="">Any type</option>{(data?.types?.length ? data.types.map((x) => [x.id, x.label || TYPE[x.id] || x.id]) : Object.entries(TYPE)).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      <div className="card overflow-hidden">
        {error ? <div className="p-6"><Notice tone="bad">Applications could not be loaded. <button className="font-semibold underline" onClick={() => void load()}>Try again</button></Notice></div>
          : !data ? <Spinner /> : data.items.length === 0 ? (
            <Empty icon={<Users size={22} />} title={all ? "No applications match" : "No applications yet"} body={all ? "Try another filter or search." : "Applications sent from the website's Apply page appear here."} />
          ) : (
            <>
            {/* Phones: one card per application */}
            <ul className="divide-y divide-line-soft md:hidden" aria-label="Applications">
              {data.items.map((r) => (
                <li key={r.id}>
                  <Link to={`/membership/${r.id}`} className="block px-4 py-3.5 no-underline transition-colors active:bg-warm/60">
                    <span className="flex items-start justify-between gap-3">
                      <span className="min-w-0">
                        <span className="block truncate font-semibold text-ink">{r.full_name}</span>
                        <span className="block truncate text-xs text-slate">{r.organization || r.email}</span>
                      </span>
                      <span className="flex-none text-xs text-mute" title={fmtDate(r.created_at, true)}>{fmtRelative(r.created_at)}</span>
                    </span>
                    <span className="mt-1 block text-xs text-slate">{typeLabel(r)} · <span className="font-mono">{r.reference}</span></span>
                    <span className="mt-2 flex flex-wrap gap-1.5">
                      <Badge tone={PAYMENT[r.payment_status]?.tone}>{PAYMENT[r.payment_status]?.label ?? r.payment_status}</Badge>
                      <Badge tone={STATUS[r.status]?.tone} dot>{STATUS[r.status]?.label ?? r.status}</Badge>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="scroll-thin hidden overflow-x-auto md:block" tabIndex={0} role="region" aria-label="Applications">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-line-soft bg-warm/60 text-xs font-semibold uppercase tracking-wide text-mute">
                  <tr><th className="px-5 py-3">Applicant</th><th className="px-4 py-3">Type</th><th className="hidden px-4 py-3 xl:table-cell">Reference</th><th className="px-4 py-3">Submitted</th><th className="px-4 py-3">Payment</th><th className="px-5 py-3">Status</th></tr>
                </thead>
                <tbody className="divide-y divide-line-soft">
                  {data.items.map((r) => (
                    <tr key={r.id} onClick={() => nav(`/membership/${r.id}`)} className="cursor-pointer transition-colors hover:bg-warm/60">
                      <td className="px-5 py-3.5">
                        <Link to={`/membership/${r.id}`} className="font-semibold text-ink no-underline hover:underline" onClick={(e) => e.stopPropagation()}>{r.full_name}</Link>
                        <p className="text-xs text-slate">{r.organization || r.email}</p>
                      </td>
                      <td className="px-4 py-3.5 text-slate">{typeLabel(r)}</td>
                      <td className="hidden px-4 py-3.5 font-mono text-xs text-slate xl:table-cell">{r.reference}</td>
                      <td className="px-4 py-3.5 text-slate" title={fmtDate(r.created_at, true)}>{fmtRelative(r.created_at)}</td>
                      <td className="px-4 py-3.5"><Badge tone={PAYMENT[r.payment_status]?.tone}>{PAYMENT[r.payment_status]?.label ?? r.payment_status}</Badge></td>
                      <td className="px-5 py-3.5"><Badge tone={STATUS[r.status]?.tone} dot>{STATUS[r.status]?.label ?? r.status}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}
      </div>
      {data && data.total > data.items.length && <p className="mt-3 text-sm text-slate">Showing {data.items.length} of {data.total}. Narrow the search to find others, or export everything.</p>}
    </div>
  );
}


/** The payment receipt the applicant uploaded: a preview for photos, and links to open or download it. */
function Receipt({ id, reference, receipt }: { id: string; reference: string; receipt: NonNullable<Detail["receipt"]> }) {
  const src = `/api/admin/applications/${id}/receipt`;
  const image = receipt.type.startsWith("image/");
  const size = receipt.size >= 1024 * 1024 ? `${(receipt.size / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(receipt.size / 1024))} KB`;
  return (
    <div className="mt-4 border-t border-line-soft pt-4">
      <p className="mb-2 text-sm font-semibold text-ink">Payment receipt</p>
      <a href={src} target="_blank" rel="noopener" className="group block overflow-hidden rounded-lg border border-line-soft no-underline hover:border-navy/40">
        {image
          ? <img src={src} alt={`Payment receipt for ${reference}`} className="max-h-72 w-full bg-warm object-contain" />
          : <span className="flex items-center gap-3 bg-warm px-4 py-5 text-navy"><FileText size={22} /><span className="font-semibold">PDF receipt</span></span>}
      </a>
      <p className="mt-2 truncate text-xs text-slate" title={receipt.name}>{receipt.name} · {size} · uploaded {fmtDate(receipt.at, true)}</p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        <a href={src} target="_blank" rel="noopener" className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-[0.8125rem] font-semibold text-navy no-underline hover:bg-warm"><ExternalLink size={14} />Open</a>
        <a href={`${src}?download=1`} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-[0.8125rem] font-semibold text-navy no-underline hover:bg-warm"><Download size={14} />Download</a>
      </div>
    </div>
  );
}

export function ApplicationDetail() {
  const { id = "" } = useParams();
  const [d, setD] = useState<{ item: Detail; history: { at: string; username: string; action: string; detail: string }[] } | null>(null);
  const [missing, setMissing] = useState(false);
  const [status, setStatus] = useState("");
  const [pay, setPay] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const confirm = useConfirm();
  const nav = useNavigate();

  const apply = (r: NonNullable<typeof d>) => { setD(r); setStatus(r.item.status); setPay(r.item.payment_status); setNotes(r.item.notes ?? ""); };
  useEffect(() => { void api<NonNullable<typeof d>>(`applications/${id}`).then(apply).catch(() => setMissing(true)); }, [id]);

  if (missing) return <div className="px-10 py-10"><Notice tone="bad">This application was not found. It may have been deleted.</Notice><Link to="/membership" className="mt-4 inline-block font-semibold">Back to applications</Link></div>;
  if (!d) return <Spinner />;
  const a = d.item;
  const dirty = status !== a.status || pay !== a.payment_status || notes !== (a.notes ?? "");

  const save = async () => {
    setBusy(true);
    try { apply(await api(`applications/${id}`, { method: "PATCH", json: { status, paymentStatus: pay, notes } })); toast("ok", "Application updated"); }
    catch { toast("bad", "Not saved. Please try again."); }
    finally { setBusy(false); }
  };
  const remove = async () => {
    if (!(await confirm({ title: "Delete this application?", danger: true, confirm: "Delete permanently", typeToConfirm: a.reference,
      body: <>All data of <strong>{a.full_name}</strong> is removed for good, including the payment report. Use this only for test entries or when the applicant asks for their data to be erased. To keep a record, set the status to Archived instead.</> }))) return;
    try { await api(`applications/${id}`, { method: "DELETE", json: { confirmReference: a.reference } }); toast("ok", "Application deleted"); nav("/membership"); }
    catch { toast("bad", "Not deleted. Please try again."); }
  };

  // The questions exactly as this applicant saw them (a snapshot stored with the application).
  type SnapField = Snapshot["sections"][number]["fields"][number];
  const shown = (f: SnapField): string => {
    const v = a.data[f.id];
    if (v === undefined || v === null || v === "" || v === false) return "";
    if (v === true) return "Yes";
    if (Array.isArray(v)) return v.map((x) => f.options?.[String(x)] ?? String(x)).join(", ");
    return f.options ? f.options[String(v)] ?? String(v) : String(v);
  };
  const row = (f: SnapField) => {
    const text = shown(f);
    if (!text || f.type === "consent") return null;
    if (f.type === "textarea") return (
      <div key={f.id} className="py-4">
        <dt className="text-sm font-semibold text-navy">{f.label}</dt>
        <dd className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-ink">{text}</dd>
      </div>
    );
    const link = f.type === "email" ? `mailto:${text}` : f.type === "phone" ? `tel:${text.replace(/[^\d+]/g, "")}` : f.type === "url" ? (/^https?:/i.test(text) ? text : `https://${text}`) : null;
    return (
      <div key={f.id} className="grid gap-1 py-3 sm:grid-cols-[13rem_1fr] sm:gap-4">
        <dt className="text-sm text-slate">{f.label}</dt>
        <dd className="min-w-0 break-words text-sm font-medium text-ink">{link ? <a href={link} target={f.type === "url" ? "_blank" : undefined} rel="noopener noreferrer" className="text-navy">{text}</a> : text}</dd>
      </div>
    );
  };
  const icons = [<User size={17} key="u" />, <Building2 size={17} key="b" />, <Users size={17} key="c" />, <FileText size={17} key="f" />];
  const consents = a.snapshot.sections.flatMap((x) => x.fields).filter((f) => f.type === "consent");
  const sections = a.snapshot.sections.map((sec, i) => {
    const rows = sec.fields.map(row).filter(Boolean);
    if (!rows.length) return null;
    return (
      <section key={i} className="card p-6">
        <h2 className="mb-2 flex items-center gap-2 text-base"><span className="text-mute">{icons[Math.min(i, icons.length - 1)]}</span>{sec.title}</h2>
        <dl className="divide-y divide-line-soft">{rows}</dl>
      </section>
    );
  });

  return (
    <div className="px-6 py-8 lg:px-10">
      <Link to="/membership" className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate no-underline hover:text-navy"><ArrowLeft size={15} />All applications</Link>
      <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3"><h1 className="text-[1.75rem] font-extrabold tracking-[-0.03em]">{a.full_name}</h1><Badge tone={STATUS[a.status]?.tone} dot>{STATUS[a.status]?.label}</Badge></div>
          <p className="mt-1 text-slate">{a.organization ? `${a.organization} · ` : ""}{typeLabel(a)} · <span className="font-mono text-sm">{a.reference}</span> · Submitted {fmtDate(a.created_at, true)}{a.locale === "pl" ? " · in Polish" : ""}</p>
        </div>
        <div className="flex gap-2">
          <a href={`mailto:${a.email}?subject=${encodeURIComponent(`Your PCCP membership application ${a.reference}`)}`} className="inline-flex h-10 items-center gap-2 rounded-lg border border-line bg-white px-4 text-sm font-semibold text-navy no-underline hover:bg-warm"><Mail size={16} />Email applicant</a>
        </div>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[1fr_22rem]">
        <div className="grid gap-6">
          {sections}
          {consents.length > 0 && (
            <section className="card p-6">
              <h2 className="mb-3 text-base">Confirmations</h2>
              <ul className="grid gap-2 text-sm">
                {consents.map((f) => <li key={f.id} className="flex gap-2"><span className={a.data[f.id] === true ? "font-bold text-ok" : "font-bold text-mute"}>{a.data[f.id] === true ? "Yes" : "No"}</span><span className="text-slate">{f.label}</span></li>)}
              </ul>
            </section>
          )}
          {a.form_version < 2 && <Notice tone="info">This application was sent with the first version of the form, before membership types and the payment screen existed.</Notice>}
          {a.form_version >= 3 && <p className="text-xs text-mute">Answered {a.form_revision ? `version ${a.form_revision}` : "the original version"} of the application form. Questions are shown as the applicant saw them.</p>}
        </div>

        <aside className="grid gap-6 xl:sticky xl:top-6">
          <section className="card p-6">
            <h2 className="mb-4 text-base">Decision</h2>
            <div className="grid gap-4">
              <label className="grid gap-1.5 text-[0.8125rem] font-semibold text-navy">Application status
                <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
              </label>
              <label className="grid gap-1.5 text-[0.8125rem] font-semibold text-navy">Membership fee
                <select className="input" value={pay} onChange={(e) => setPay(e.target.value)}>{Object.entries(PAYMENT).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
              </label>
              <label className="grid gap-1.5 text-[0.8125rem] font-semibold text-navy">Internal notes
                <AutoText value={notes} onChange={setNotes} minRows={3} placeholder="Only visible in the admin" />
              </label>
              <Button variant="navy" busy={busy} disabled={!dirty} onClick={() => void save()}>Save changes</Button>
              {a.reviewed_at && <p className="text-xs text-mute">Last decision {fmtRelative(a.reviewed_at)}{a.reviewed_by ? ` by ${a.reviewed_by}` : ""}</p>}
            </div>
          </section>

          <section className="card p-6">
            <h2 className="mb-3 text-base">Payment</h2>
            <dl className="grid gap-2.5 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-slate">Fee</dt><dd className="font-semibold">{php(a.fee_centavos)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-slate">Status</dt><dd><Badge tone={PAYMENT[a.payment_status]?.tone}>{PAYMENT[a.payment_status]?.label}</Badge></dd></div>
              {a.payment_reported_at && <>
                <div className="flex justify-between gap-3"><dt className="text-slate">Reported</dt><dd>{fmtDate(a.payment_reported_at, true)}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-slate">Transfer date</dt><dd>{fmtDate(a.payment_date)}</dd></div>
                {a.payment_reference && <div className="flex justify-between gap-3"><dt className="text-slate">Bank reference</dt><dd className="font-mono text-xs">{a.payment_reference}</dd></div>}
                {a.payment_payer && <div className="flex justify-between gap-3"><dt className="text-slate">Paid by</dt><dd>{a.payment_payer}</dd></div>}
              </>}
              {a.payment_confirmed_at && <div className="flex justify-between gap-3"><dt className="text-slate">Confirmed</dt><dd>{fmtDate(a.payment_confirmed_at, true)}</dd></div>}
            </dl>
            {a.receipt && <Receipt id={a.id} reference={a.reference} receipt={a.receipt} />}
            {!a.payment_reported_at && a.payment_status === "awaiting" && <p className="mt-3 text-xs text-mute">The applicant has not reported a transfer yet. If PCCP received the fee, set it to Paid.</p>}
            {a.payment_status === "reported" && <p className="mt-3 text-xs text-warn">Check the receipt against PCCP's BDO account, then set the fee to Paid.</p>}
          </section>

          {d.history.length > 0 && (
            <section className="card p-6">
              <h2 className="mb-3 text-base">History</h2>
              <ol className="grid gap-3">
                {d.history.map((h, i) => (
                  <li key={i} className="text-sm"><p className="text-ink">{h.detail || h.action}</p><p className="text-xs text-mute">{fmtDate(h.at, true)}{h.username ? ` · ${h.username}` : ""}</p></li>
                ))}
              </ol>
            </section>
          )}

          <section className="rounded-xl border border-red/20 bg-white p-5">
            <h2 className="text-sm">Delete application</h2>
            <p className="mt-1 text-xs text-slate">For test entries, or when the applicant asks for erasure.</p>
            <Button size="sm" variant="danger-ghost" className="mt-3" icon={<Trash2 size={14} />} onClick={() => void remove()}>Delete permanently</Button>
          </section>
        </aside>
      </div>
      <p className="mt-8 flex items-center gap-2 text-xs text-mute"><Phone size={12} />Contact applicants only for their application. <a href="/en/privacy/" target="_blank" rel="noopener" className="inline-flex items-center gap-1">Privacy Policy<ExternalLink size={11} /></a></p>
    </div>
  );
}
