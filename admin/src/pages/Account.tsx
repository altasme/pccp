import { useEffect, useState } from "react";
import { api, type User } from "../api";
import { Badge, PageHeader, Spinner, fmtDate, fmtRelative, useToast } from "../ui";
import { PasswordForm } from "./Auth";
import { ACTION } from "./Dashboard";

type Entry = { at: string; username: string | null; action: string; target: string; detail: string };

export function Account({ user, onUser }: { user: User; onUser: (u: User) => void }) {
  const [log, setLog] = useState<Entry[] | null>(null);
  const toast = useToast();
  useEffect(() => { void api<{ items: Entry[] }>("audit").then((r) => setLog(r.items)).catch(() => setLog([])); }, []);
  return (
    <div className="px-6 py-8 lg:px-10">
      <PageHeader title="Account and activity" description="Your sign-in details and a record of every change made in the admin." />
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
