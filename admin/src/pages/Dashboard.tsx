import { ArrowRight, Banknote, Globe, ImageIcon, Inbox, Newspaper, PenSquare, UploadCloud, UserCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { NEWS } from "../../../src/content/news";
import { api, type User } from "../api";
import { Badge, Notice, Spinner, fmtDate, fmtRelative } from "../ui";
import { PAYMENT, STATUS, TYPE } from "./Membership";

type D = {
  applications: { total: number; byStatus: { status: string; n: number }[]; byPayment: { payment_status: string; n: number }[]; recent: { id: string; reference: string; created_at: string; status: string; payment_status: string; membership_type: string; full_name: string; organization: string }[] };
  site: { state: { version: number; content_version: number; updated_at: string } | null; lastPublish: { version: number; published_at: string; published_by: string; summary: string } | null };
  news: { kind: string; status: string; n: number }[]; media: number;
  activity: { at: string; username: string; action: string; target: string }[];
};

export const ACTION: Record<string, string> = {
  login: "Signed in", "password.change": "Changed their password", "content.publish": "Published website changes", "content.restore": "Restored a website version",
  "application.update": "Updated an application", "application.delete": "Deleted an application", "applications.export": "Exported applications",
  "news.create": "Posted news", "news.update": "Edited an article", "news.edit-built-in": "Edited an original article", "news.hide": "Hid an article", "news.show": "Showed an article", "news.delete": "Deleted an article", "news.revert": "Restored an original article",
  "media.upload": "Uploaded a photo", "media.delete": "Deleted a photo", "user.seed": "Account created or reset by Altaventures",
};

const greeting = () => { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"; };

export function Dashboard({ user }: { user: User }) {
  const [d, setD] = useState<D | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => { void api<D>("dashboard").then(setD).catch(() => setErr(true)); }, []);
  if (err) return <div className="p-10"><Notice tone="bad">The dashboard could not be loaded. Reload the page to try again.</Notice></div>;
  if (!d) return <Spinner />;
  const st = Object.fromEntries(d.applications.byStatus.map((x) => [x.status, x.n]));
  const pay = Object.fromEntries(d.applications.byPayment.map((x) => [x.payment_status, x.n]));
  const posts = d.news.filter((n) => n.kind === "post" && n.status === "published").reduce((a, b) => a + b.n, 0);
  const removed = d.news.filter((n) => n.kind === "hide" || (n.kind === "edit" && n.status === "hidden")).reduce((a, b) => a + b.n, 0);
  const liveArticles = NEWS.length - removed + posts;

  const stats = [
    { label: "New applications", value: st.new ?? 0, sub: `${d.applications.total} in total`, icon: <Inbox size={18} />, to: "/membership?status=new", tone: (st.new ?? 0) > 0 ? "text-red" : "text-navy" },
    { label: "Payments to check", value: pay.reported ?? 0, sub: `${pay.confirmed ?? 0} confirmed paid`, icon: <Banknote size={18} />, to: "/membership?payment=reported", tone: (pay.reported ?? 0) > 0 ? "text-warn" : "text-navy" },
    { label: "Approved members", value: st.approved ?? 0, sub: `${st.in_review ?? 0} in review`, icon: <UserCheck size={18} />, to: "/membership?status=approved", tone: "text-navy" },
    { label: "Articles live", value: liveArticles, sub: `${posts} posted here`, icon: <Newspaper size={18} />, to: "/news", tone: "text-navy" },
  ];

  return (
    <div className="px-6 py-8 lg:px-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate">{new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
          <h1 className="mt-1 text-[1.875rem] font-extrabold tracking-[-0.03em]">{greeting()}, {user.displayName || user.username}</h1>
        </div>
        <a href="/en/" target="_blank" rel="noopener" className="inline-flex h-10 items-center gap-2 rounded-lg border border-line bg-white px-4 text-sm font-semibold text-navy no-underline hover:bg-warm"><Globe size={16} />Open the website</a>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} to={s.to} className="card group p-4 no-underline sm:p-5 transition-shadow hover:shadow-md">
            <div className="flex items-center justify-between text-mute"><span className="text-sm font-semibold text-slate">{s.label}</span>{s.icon}</div>
            <p className={`mt-3 font-display text-[2.25rem] font-extrabold leading-none tracking-[-0.04em] tabular-nums ${s.tone}`}>{s.value}</p>
            <p className="mt-2 flex items-center justify-between text-xs text-mute">{s.sub}<ArrowRight size={14} className="opacity-0 transition-opacity group-hover:opacity-100" /></p>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[1fr_22rem]">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-line-soft px-5 py-4">
            <h2 className="text-base">Latest applications</h2>
            <Link to="/membership" className="text-sm font-semibold no-underline">View all</Link>
          </div>
          {d.applications.recent.length === 0 ? <p className="px-5 py-10 text-center text-sm text-slate">No applications yet. They appear here as soon as someone applies on the website.</p> : (
            <ul className="divide-y divide-line-soft">
              {d.applications.recent.map((a) => (
                <li key={a.id}>
                  <Link to={`/membership/${a.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3.5 no-underline hover:bg-warm/60">
                    <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-navy/[0.07] text-sm font-bold text-navy">{a.full_name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase()}</span>
                    <span className="min-w-0 flex-1 basis-40"><span className="block truncate text-sm font-semibold text-ink">{a.full_name}</span><span className="block truncate text-xs text-slate">{a.organization || TYPE[a.membership_type]} · {fmtRelative(a.created_at)}</span></span>
                    <span className="flex w-full flex-wrap gap-1.5 pl-[3.25rem] sm:w-auto sm:pl-0">
                      <Badge tone={PAYMENT[a.payment_status]?.tone}>{PAYMENT[a.payment_status]?.label}</Badge>
                      <Badge tone={STATUS[a.status]?.tone} dot>{STATUS[a.status]?.label}</Badge>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="grid gap-6">
          <section className="card p-5">
            <h2 className="mb-3 text-base">Quick actions</h2>
            <div className="grid gap-2">
              {[
                { to: "/news?compose=1", icon: <PenSquare size={17} />, label: "Post news", sub: "Share an update or event" },
                { to: "/website", icon: <Globe size={17} />, label: "Edit the website", sub: "Text and images, page by page" },
                { to: "/media", icon: <ImageIcon size={17} />, label: "Upload photos", sub: `${d.media} in the library` },
              ].map((q) => (
                <Link key={q.to} to={q.to} className="flex items-center gap-3 rounded-lg border border-line-soft px-3.5 py-3 no-underline transition-colors hover:border-navy/25 hover:bg-warm/60">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-navy text-white">{q.icon}</span>
                  <span><span className="block text-sm font-semibold text-ink">{q.label}</span><span className="block text-xs text-slate">{q.sub}</span></span>
                </Link>
              ))}
            </div>
          </section>

          <section className="card p-5">
            <h2 className="mb-1 flex items-center gap-2 text-base"><UploadCloud size={17} className="text-mute" />Website</h2>
            <p className="text-sm text-slate">{d.site.lastPublish ? <>Last published {fmtRelative(d.site.lastPublish.published_at)} by {d.site.lastPublish.published_by}.</> : "No edits published yet. The website shows its original content."}</p>
            {d.site.lastPublish?.summary && <p className="mt-1 text-xs text-mute">{d.site.lastPublish.summary}</p>}
          </section>

          {d.activity.length > 0 && (
            <section className="card p-5">
              <div className="mb-3 flex items-center justify-between"><h2 className="text-base">Recent activity</h2><Link to="/account/security" className="text-xs font-semibold no-underline">All activity</Link></div>
              <ol className="grid gap-3">
                {d.activity.map((a, i) => (
                  <li key={i} className="flex gap-3 text-sm">
                    <span className="mt-1.5 h-1.5 w-1.5 flex-none rounded-full bg-navy/30" />
                    <span className="min-w-0"><span className="block text-ink"><strong className="font-semibold">{a.username}</strong> {(ACTION[a.action] ?? a.action).toLowerCase()}</span><span className="block text-xs text-mute" title={fmtDate(a.at, true)}>{fmtRelative(a.at)}</span></span>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
