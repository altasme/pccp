import * as Dialog from "@radix-ui/react-dialog";
import { ArrowRight, ChevronDown, Menu, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { NavLink, useLocation } from "react-router-dom";
import { routePath, splitPath } from "../../lib/locale";
import { LLink, useLocale } from "../../lib/locale-context";
import { track } from "../../lib/analytics";
import { ButtonLink } from "../ui/Button";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { Logo } from "./Logo";
import { buildNav, type NavItem } from "./nav";

type Flags = { hasHistory: boolean; hasLeadership: boolean };

function DesktopItem({ item, open, onToggle, onClose }: { item: NavItem; open: boolean; onToggle: () => void; onClose: () => void }) {
  const { t } = useTranslation("common");
  const locale = useLocale();
  const { pathname } = useLocation();
  const { rest } = splitPath(pathname);
  const inSection = item.match !== "" && (rest === item.match || rest.startsWith(`${item.match}/`));
  if (!item.children) {
    return (
      <NavLink to={routePath(locale, item.to ?? "")} end={item.to === ""} className="nav-link" onClick={onClose}>
        {t(item.label)}
      </NavLink>
    );
  }
  const id = `menu-${item.id}`;
  return (
    <div className="relative">
      <button type="button" className="nav-link" aria-expanded={open} aria-controls={id} data-open={open || inSection} aria-current={inSection ? "true" : undefined} onClick={onToggle}>
        {t(item.label)}
        <ChevronDown size={15} aria-hidden className={`transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul id={id} className="menu-in absolute left-[-1.25rem] top-full z-50 mt-3 min-w-[19rem] rounded-lg border border-line bg-white py-2 shadow-[0_28px_60px_-30px_rgba(11,29,48,0.45)]">
          {item.children.map((c) => {
            const current = rest.replace(/\/$/, "") === c.to;
            return (
              <li key={c.to}>
                <LLink to={c.to} onClick={onClose} aria-current={current ? "page" : undefined} className={`group mx-2 flex items-center justify-between gap-6 rounded-md px-4 py-3 text-[0.95rem] font-semibold no-underline transition-colors hover:bg-warm hover:text-navy ${current ? "bg-warm text-navy" : "text-navy/85"}`}>
                  {t(c.label)}
                  <ArrowRight size={16} aria-hidden className={`text-red transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100 ${current ? "opacity-100" : "-translate-x-1 opacity-0"}`} />
                </LLink>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function Header({ flags }: { flags: Flags }) {
  const { t } = useTranslation("common");
  const { pathname } = useLocation();
  const [open, setOpen] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { rest } = splitPath(pathname);
  const bar = useRef<HTMLDivElement>(null);
  const nav = buildNav(flags);

  useEffect(() => { setOpen(null); setMobile(false); }, [pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (bar.current && !bar.current.contains(e.target as Node)) setOpen(null); };
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const trigger = bar.current?.querySelector<HTMLElement>(`[aria-controls="menu-${open}"]`);
      setOpen(null);
      trigger?.focus();
    };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);

  return (
    <header className={`sticky top-0 z-50 border-b border-line bg-white transition-shadow duration-300 ${scrolled ? "shadow-[0_10px_28px_-20px_rgba(11,29,48,0.4)]" : ""}`}>
      <div className={`container-x flex items-center justify-between gap-4 transition-all duration-300 ${scrolled ? "h-[4.25rem]" : "h-20"}`}>
        <LLink to="" aria-label={t("brand.homeLabel")} className="flex-none">
          <Logo height={scrolled ? 36 : 42} />
        </LLink>
        <nav aria-label={t("nav.primary")} className="hidden items-center gap-0.5 xl:flex 2xl:gap-2" ref={bar}>
          {/* The logo is the home link on desktop, so the nav starts at About. */}
          {nav.filter((item) => item.to !== "").map((item) => (
            <DesktopItem key={item.id} item={item} open={open === item.id} onToggle={() => setOpen(open === item.id ? null : item.id)} onClose={() => setOpen(null)} />
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <div className="hidden xl:block"><LanguageSwitcher /></div>
          <ButtonLink to="membership/apply" variant="red" arrow={false} className="!min-h-[2.75rem] !px-5 whitespace-nowrap max-xl:!hidden" onClick={() => track("membership_apply_click", { channel: "header" })}>
            {t("btn.becomeMember")}
          </ButtonLink>
          <Dialog.Root open={mobile} onOpenChange={setMobile}>
            <Dialog.Trigger className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-line text-navy xl:hidden" aria-label={t("nav.openMenu")}>
              <Menu size={22} aria-hidden />
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-[60] bg-navy-deep/60" />
              <Dialog.Content className="fixed inset-0 z-[70] flex flex-col bg-white text-ink" aria-describedby={undefined}>
                <Dialog.Title className="sr-only">{t("nav.menu")}</Dialog.Title>
                <div className="container-x flex h-[4.5rem] flex-none items-center justify-between border-b border-line">
                  <Logo height={34} />
                  <Dialog.Close className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-line text-navy" aria-label={t("nav.closeMenu")}>
                    <X size={22} aria-hidden />
                  </Dialog.Close>
                </div>
                <nav aria-label={t("nav.primary")} className="container-x flex-1 overflow-y-auto overscroll-contain pb-8 pt-2">
                  <ul>
                    {nav.map((item) => (
                      <li key={item.id} className="border-b border-line">
                        {item.children ? (
                          <MobileGroup label={t(item.label)} active={item.children.some((c) => rest.replace(/\/$/, "").startsWith(c.to))}>
                            {item.children.map((c) => {
                              const current = rest.replace(/\/$/, "") === c.to;
                              return (
                                <li key={c.to}>
                                  <LLink to={c.to} aria-current={current ? "page" : undefined}
                                    className={`flex min-h-[3rem] items-center gap-3 rounded-[6px] px-3 text-[1.0625rem] no-underline transition-colors active:bg-warm ${current ? "bg-warm font-semibold text-navy" : "text-ink"}`}>
                                    {current && <span aria-hidden className="h-1.5 w-1.5 flex-none rounded-full bg-red" />}{t(c.label)}
                                  </LLink>
                                </li>
                              );
                            })}
                          </MobileGroup>
                        ) : (
                          <LLink to={item.to ?? ""} className="flex min-h-[4rem] items-center font-display text-[1.375rem] font-extrabold tracking-[-0.02em] text-navy no-underline">{t(item.label)}</LLink>
                        )}
                      </li>
                    ))}
                  </ul>
                </nav>
                <div className="flex-none border-t border-line bg-white pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
                  <div className="container-x flex items-center gap-4">
                    <ButtonLink to="membership/apply" variant="red" arrow={false} className="flex-1" onClick={() => track("membership_apply_click", { channel: "mobile_menu" })}>{t("btn.becomeMember")}</ButtonLink>
                    <LanguageSwitcher />
                  </div>
                </div>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      </div>
    </header>
  );
}

/** A collapsible group in the phone menu: a large heading row that opens its links; the current section starts open. */
function MobileGroup({ label, active, children }: { label: string; active: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(active);
  const id = useId();
  return (
    <>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}
        className="flex min-h-[4rem] w-full items-center justify-between gap-4 text-left font-display text-[1.375rem] font-extrabold tracking-[-0.02em] text-navy">
        {label}
        <ChevronDown aria-hidden size={22} className={`flex-none text-slate transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
      </button>
      <ul id={id} hidden={!open} className="-mx-3 pb-4">{children}</ul>
    </>
  );
}
