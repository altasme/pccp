import {
  CalendarCheck, Check, Code2, Copy, CreditCard, Crown, Globe, Headset, Inbox, LifeBuoy, Mail, MessageCircle, Phone, Send, Sparkles,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { ACCOUNT, UPGRADES, UPGRADE_CONTACT, type Upgrade, type UpgradeGroup } from "../account/plan";
import { api, type User } from "../api";
import { Badge, Button, Modal, PageHeader, Spinner, fmtDate, fmtRelative, useToast } from "../ui";
import { PasswordForm } from "./Auth";
import { ACTION } from "./Dashboard";

type Entry = { at: string; username: string | null; action: string; target: string; detail: string };

function AccountTabs() {
  const tab = ({ isActive }: { isActive: boolean }) =>
    `-mb-px inline-flex flex-none items-center whitespace-nowrap border-b-2 px-3.5 py-2.5 text-sm font-semibold no-underline transition-colors ${isActive ? "border-red text-navy" : "border-transparent text-slate hover:text-navy"}`;
  return (
    <nav aria-label="Account" className="scroll-thin mb-7 flex gap-1 overflow-x-auto border-b border-line-soft">
      <NavLink to="/account" end className={tab}>Services and upgrades</NavLink>
      <NavLink to="/account/security" className={tab}>Sign-in and activity</NavLink>
    </nav>
  );
}

/* ---------- Services and upgrades ---------- */
const ICONS: Record<string, ReactNode> = {
  mail: <Mail size={18} />, inboxes: <Inbox size={18} />, send: <Send size={18} />, card: <CreditCard size={18} />, calendar: <CalendarCheck size={18} />,
  lifebuoy: <LifeBuoy size={18} />, headset: <Headset size={18} />, crown: <Crown size={18} />, code: <Code2 size={18} />,
};
const GROUPS: UpgradeGroup[] = ["Email", "Features", "Support and development"];

export function Account() {
  const [upgrade, setUpgrade] = useState<Upgrade | null>(null);
  const renewal = ACCOUNT.renewalDate ? fmtDate(ACCOUNT.renewalDate) : null;
  return (
    <div className="px-4 py-8 sm:px-6 lg:px-10">
      <PageHeader title="Account" description="Your website's domain and the services you can add to it." />
      <AccountTabs />

      <section className="card overflow-hidden" aria-labelledby="acct-details">
        <h2 id="acct-details" className="border-b border-line-soft px-5 py-4 text-base sm:px-6">Account details</h2>
        <div className="grid gap-px bg-line-soft sm:grid-cols-2">
          <div className="bg-white px-5 py-5 sm:px-6">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-mute">Domain</p>
            <p className="mt-2 flex items-center gap-2.5 font-display text-xl font-extrabold tracking-[-0.02em] text-navy"><Globe size={18} className="text-mute" />{ACCOUNT.domain}</p>
          </div>
          <div className="bg-white px-5 py-5 sm:px-6">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-mute">Next renewal</p>
            <p className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className={`font-display text-xl font-extrabold tracking-[-0.02em] ${renewal ? "text-navy" : "text-slate"}`}>{renewal ?? "To be confirmed"}</span>
              <span className="text-base font-bold tabular-nums text-ink">{ACCOUNT.renewalPrice}</span>
            </p>
          </div>
        </div>
        <p className="border-t border-line-soft bg-warm/60 px-5 py-3 text-sm text-slate sm:px-6"><span className="font-semibold text-ink">Note:</span> {ACCOUNT.renewalNote}</p>
      </section>

      <section className="mt-10" aria-labelledby="acct-upgrades">
        <div className="mb-5">
          <h2 id="acct-upgrades" className="text-xl">Account upgrades</h2>
          <p className="mt-1 text-sm text-slate">Add these to PCCP's website at any time. Choose Upgrade and we will set it up for you.</p>
        </div>
        <div className="grid gap-8">
          {GROUPS.map((g) => (
            <div key={g}>
              <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.08em] text-mute">{g}</h3>
              <ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
                {UPGRADES.filter((u) => u.group === g).map((u) => (
                  <li key={u.id} className="card flex flex-col p-5">
                    <div className="flex items-start gap-3.5">
                      <span className="grid h-10 w-10 flex-none place-items-center rounded-lg bg-navy text-white">{ICONS[u.icon] ?? <Sparkles size={18} />}</span>
                      <div className="min-w-0">
                        <p className="font-bold leading-snug text-navy">{u.name}</p>
                        <p className="mt-1 font-display text-lg font-extrabold tracking-[-0.02em] tabular-nums text-ink">{u.price}</p>
                      </div>
                    </div>
                    {u.terms && <p className="mt-3 text-sm text-slate">{u.terms}</p>}
                    <div className="mt-auto pt-5">
                      <Button variant="primary" size="sm" className="w-full sm:w-auto" icon={<Sparkles size={14} />} onClick={() => setUpgrade(u)} aria-label={`Upgrade: ${u.name}`}>Upgrade</Button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <UpgradeDialog upgrade={upgrade} onClose={() => setUpgrade(null)} />
    </div>
  );
}

/** Upgrades are arranged with ALTAVENTURES directly: this shows how to reach them by WhatsApp or Viber. */
function UpgradeDialog({ upgrade, onClose }: { upgrade: Upgrade | null; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const digits = UPGRADE_CONTACT.phone.replace(/\D/g, "");
  const message = upgrade ? `Hi ${UPGRADE_CONTACT.name}, I'd like to upgrade the PCCP website (${ACCOUNT.domain}) with ${upgrade.name} (${upgrade.price}).` : "";
  const whatsapp = `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
  const viber = `viber://chat?number=${encodeURIComponent(UPGRADE_CONTACT.phone)}`;
  return (
    <Modal open={!!upgrade} onOpenChange={(o) => { if (!o) { onClose(); setCopied(false); } }}
      title={upgrade ? `Upgrade to ${upgrade.name}` : "Upgrade"}
      description="Reach out to us to upgrade. We will confirm the details and set it up for you.">
      {upgrade && (
        <div className="grid gap-5">
          <div className="flex items-center justify-between gap-4 rounded-xl bg-warm px-4 py-3.5">
            <span className="min-w-0 text-sm font-semibold text-navy">{upgrade.name}</span>
            <span className="flex-none font-bold tabular-nums text-ink">{upgrade.price}</span>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <a href={whatsapp} target="_blank" rel="noopener noreferrer"
              className="inline-flex h-12 items-center justify-center gap-2.5 rounded-lg bg-[#0B6E4F] px-4 text-sm font-semibold text-white no-underline transition-colors hover:bg-[#08583F] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#0B6E4F]/35">
              <MessageCircle size={18} />Chat on WhatsApp
            </a>
            <a href={viber}
              className="inline-flex h-12 items-center justify-center gap-2.5 rounded-lg bg-[#59509E] px-4 text-sm font-semibold text-white no-underline transition-colors hover:bg-[#4A4285] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#59509E]/35">
              <Phone size={18} />Chat on Viber
            </a>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft pt-4">
            <div>
              <p className="text-xs text-slate">WhatsApp and Viber</p>
              <p className="font-bold tabular-nums text-ink">{UPGRADE_CONTACT.phoneDisplay}</p>
            </div>
            <Button size="sm" icon={copied ? <Check size={14} /> : <Copy size={14} />}
              onClick={() => { void navigator.clipboard.writeText(UPGRADE_CONTACT.phone).then(() => setCopied(true)); }}>{copied ? "Copied" : "Copy number"}</Button>
          </div>
          <p className="text-xs text-mute">WhatsApp opens with a message about this upgrade ready to send. Viber opens the Viber app, if it is installed.</p>
        </div>
      )}
    </Modal>
  );
}

/* ---------- Sign-in and activity ---------- */
export function AccountSecurity({ user, onUser }: { user: User; onUser: (u: User) => void }) {
  const [log, setLog] = useState<Entry[] | null>(null);
  const toast = useToast();
  useEffect(() => { void api<{ items: Entry[] }>("audit").then((r) => setLog(r.items)).catch(() => setLog([])); }, []);
  return (
    <div className="px-4 py-8 sm:px-6 lg:px-10">
      <PageHeader title="Account" description="Your sign-in details and a record of every change made in the admin." />
      <AccountTabs />
      <div className="grid items-start gap-6 xl:grid-cols-[24rem_1fr]">
        <div className="grid gap-6">
          <section className="card p-6">
            <h2 className="text-base">Your account</h2>
            <dl className="mt-4 grid gap-2.5 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-slate">Username</dt><dd className="font-semibold">{user.username}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-slate">Last sign-in</dt><dd>{user.lastLoginAt ? fmtDate(user.lastLoginAt, true) : "Now"}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-slate">Password changed</dt><dd>{user.passwordChangedAt ? fmtRelative(user.passwordChangedAt) : "Never"}</dd></div>
            </dl>
          </section>
          <section className="card p-6">
            <h2 className="mb-1 text-base">Change password</h2>
            <p className="mb-5 text-sm text-slate">Changing it signs you out on every other device.</p>
            <PasswordForm user={user} onDone={(u) => { onUser(u); toast("ok", "Password changed"); }} />
          </section>
        </div>

        <section className="card overflow-hidden">
          <h2 className="border-b border-line-soft px-5 py-4 text-base">Activity log</h2>
          {!log ? <Spinner /> : log.length === 0 ? <p className="px-5 py-10 text-center text-sm text-slate">No activity yet.</p> : (
            <>
            <ul className="divide-y divide-line-soft md:hidden" aria-label="Activity log">
              {log.map((e, i) => (
                <li key={i} className="px-5 py-3 text-sm">
                  <span className="flex items-center justify-between gap-3">
                    <span className="font-semibold text-ink">{ACTION[e.action] ?? e.action}</span>
                    <span className="flex-none text-xs text-mute" title={fmtDate(e.at, true)}>{fmtRelative(e.at)}</span>
                  </span>
                  <span className="mt-1 flex items-start gap-2 text-xs text-slate"><Badge tone="navy">{e.username ?? "system"}</Badge>
                    <span className="min-w-0 break-words pt-0.5">{[e.target, e.detail].filter(Boolean).join(" · ")}</span></span>
                </li>
              ))}
            </ul>
            <div className="scroll-thin hidden overflow-x-auto md:block" tabIndex={0} role="region" aria-label="Activity log">
              <table className="w-full text-left text-sm">
                <thead className="bg-warm/60 text-xs font-semibold uppercase tracking-wide text-mute"><tr><th className="px-5 py-2.5">When</th><th className="px-4 py-2.5">Who</th><th className="px-4 py-2.5">What</th><th className="px-5 py-2.5">Details</th></tr></thead>
                <tbody className="divide-y divide-line-soft">
                  {log.map((e, i) => (
                    <tr key={i}>
                      <td className="whitespace-nowrap px-5 py-3 text-slate" title={fmtDate(e.at, true)}>{fmtRelative(e.at)}</td>
                      <td className="px-4 py-3"><Badge tone="navy">{e.username ?? "system"}</Badge></td>
                      <td className="px-4 py-3 text-ink">{ACTION[e.action] ?? e.action}</td>
                      <td className="px-5 py-3 text-slate"><span className="block max-w-[14rem] truncate lg:max-w-[22rem] xl:max-w-[30rem]" title={[e.target, e.detail].filter(Boolean).join(" · ")}>{[e.target, e.detail].filter(Boolean).join(" · ")}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
