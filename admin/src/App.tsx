import { CircleUserRound, ExternalLink, Globe, Image as ImageIcon, LayoutDashboard, LogOut, Menu, Newspaper, UserCircle, Users, X } from "lucide-react";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { BrowserRouter, NavLink, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { api, setUnauthenticatedHandler, type User } from "./api";
import { Account, AccountSecurity } from "./pages/Account";
import { ForcedPasswordChange, Login } from "./pages/Auth";
import { Dashboard } from "./pages/Dashboard";
import { Media } from "./pages/Media";
import { ApplicationDetail, Applications } from "./pages/Membership";
import { FormBuilder } from "./pages/FormBuilder";
import { News } from "./pages/News";
import { Website } from "./pages/Website";
import { ConfirmProvider, Spinner, ToastProvider } from "./ui";

const NAV: { to: string; label: string; icon: ReactNode; end?: boolean }[] = [
  { to: "/", label: "Dashboard", icon: <LayoutDashboard size={18} />, end: true },
  { to: "/website", label: "Website", icon: <Globe size={18} /> },
  { to: "/membership", label: "Membership", icon: <Users size={18} /> },
  { to: "/news", label: "News", icon: <Newspaper size={18} /> },
  { to: "/media", label: "Photos", icon: <ImageIcon size={18} /> },
  { to: "/account", label: "Account", icon: <CircleUserRound size={18} /> },
];

function Shell({ user, onLogout, children }: { user: User; onLogout: () => void; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useEffect(() => setOpen(false), [loc.pathname]);
  const initials = (user.displayName || user.username).slice(0, 2).toUpperCase();
  const side = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center gap-3 border-b border-line-soft px-5">
        <img src="/brand/pccp-logo-320.webp" alt="" className="h-9 w-auto" />
        <span className="leading-tight"><span className="block font-display text-[0.9375rem] font-extrabold tracking-[-0.02em] text-navy">PCCP</span><span className="block text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-mute">Admin</span></span>
      </div>
      <nav aria-label="Admin" className="flex-1 px-3 py-4">
        <ul className="grid gap-0.5">
          {NAV.map((n) => (
            <li key={n.to}>
              <NavLink to={n.to} end={n.end} className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold no-underline transition-colors ${isActive ? "bg-navy text-white shadow-sm" : "text-slate hover:bg-warm hover:text-navy"}`}>
                {n.icon}{n.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="border-t border-line-soft p-3">
        <a href="/en/" target="_blank" rel="noopener" className="mb-1 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-slate no-underline hover:bg-warm hover:text-navy"><ExternalLink size={18} />View website</a>
        <NavLink to="/account/security" className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2 no-underline transition-colors ${isActive ? "bg-warm" : "hover:bg-warm"}`}>
          <span className="grid h-8 w-8 place-items-center rounded-full bg-red text-xs font-bold text-white">{initials}</span>
          <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-ink">{user.displayName || user.username}</span><span className="block text-xs text-mute">Sign-in and activity</span></span>
          <UserCircle size={16} className="text-mute" />
        </NavLink>
        <button type="button" onClick={onLogout} className="mt-1 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-slate hover:bg-warm hover:text-navy"><LogOut size={18} />Sign out</button>
      </div>
    </div>
  );
  return (
    <div className="flex min-h-full">
      <aside className="sticky top-0 hidden h-screen w-64 flex-none border-r border-line-soft bg-white lg:block">{side}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button type="button" className="absolute inset-0 bg-navy-deep/40" onClick={() => setOpen(false)} aria-label="Close menu" />
          <aside className="rise absolute inset-y-0 left-0 w-72 bg-white shadow-2xl">{side}<button type="button" onClick={() => setOpen(false)} className="absolute right-3 top-4 grid h-9 w-9 place-items-center rounded-lg text-slate hover:bg-warm" aria-label="Close menu"><X size={18} /></button></aside>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line-soft bg-white px-4 lg:hidden">
          <button type="button" onClick={() => setOpen(true)} className="grid h-10 w-10 place-items-center rounded-lg text-navy hover:bg-warm" aria-label="Open menu"><Menu size={20} /></button>
          <img src="/brand/pccp-logo-320.webp" alt="PCCP" className="h-8 w-auto" />
          <span className="text-sm font-semibold text-mute">Admin</span>
        </header>
        <main id="main" className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}

export function App() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  useEffect(() => {
    setUnauthenticatedHandler(() => setUser(null));
    void api<{ user: User | null }>("me").then((r) => setUser(r.user)).catch(() => setUser(null));
  }, []);
  const logout = useCallback(async () => {
    await api("logout", { method: "POST" }).catch(() => undefined);
    setUser(null);
  }, []);

  if (user === undefined) return <div className="grid h-full place-items-center"><Spinner /></div>;
  return (
    <ToastProvider>
      <ConfirmProvider>
        {user === null ? <Login onLogin={setUser} />
          : user.mustChangePassword ? <ForcedPasswordChange user={user} onDone={setUser} onLogout={() => void logout()} />
          : (
            <BrowserRouter basename="/admin">
              <Shell user={user} onLogout={() => void logout()}>
                <Routes>
                  <Route path="/" element={<Dashboard user={user} />} />
                  <Route path="/website" element={<Website />} />
                  <Route path="/website/:page" element={<Website />} />
                  <Route path="/membership" element={<Applications />} />
                  <Route path="/membership/form" element={<FormBuilder />} />
                  <Route path="/membership/:id" element={<ApplicationDetail />} />
                  <Route path="/news" element={<News />} />
                  <Route path="/media" element={<Media />} />
                  <Route path="/account" element={<Account />} />
                  <Route path="/account/security" element={<AccountSecurity user={user} onUser={setUser} />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Shell>
            </BrowserRouter>
          )}
      </ConfirmProvider>
    </ToastProvider>
  );
}
