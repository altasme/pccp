import * as Dialog from "@radix-ui/react-dialog";
import { ChevronDown, Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { NavLink, useLocation } from "react-router-dom";
import { localePath, splitPath } from "../../lib/locale";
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
      <NavLink to={localePath(locale, item.to ?? "")} end={item.to === ""} className="nav-link" onClick={onClose}>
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
        <ul id={id} className="absolute left-[-1rem] top-full z-50 mt-2 min-w-[17rem] border border-navy bg-white p-2 shadow-[0_24px_50px_-28px_rgba(11,29,48,0.5)]">
          {item.children.map((c) => (
            <li key={c.to}>
              <LLink to={c.to} onClick={onClose} className="block px-4 py-2.5 text-[0.92rem] font-medium text-navy no-underline hover:bg-warm hover:underline">
                {t(c.label)}
              </LLink>
            </li>
          ))}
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
    <header className={`sticky top-0 z-50 bg-paper transition-shadow duration-300 ${scrolled ? "shadow-[0_10px_28px_-20px_rgba(11,29,48,0.5)]" : ""}`}>
      <div aria-hidden className="h-1 bg-navy" />
      <div className={`container-x flex items-center justify-between gap-4 transition-all duration-300 ${scrolled ? "h-[4.25rem]" : "h-20"}`}>
        <LLink to="" aria-label={t("brand.homeLabel")} className="flex-none">
          <Logo height={scrolled ? 36 : 42} />
        </LLink>
        <nav aria-label={t("nav.primary")} className="hidden items-center gap-5 xl:gap-5 xl:flex" ref={bar}>
          {nav.map((item) => (
            <DesktopItem key={item.id} item={item} open={open === item.id} onToggle={() => setOpen(open === item.id ? null : item.id)} onClose={() => setOpen(null)} />
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <div className="hidden xl:block"><LanguageSwitcher /></div>
          <ButtonLink to="membership/apply" variant="red" arrow={false} className="hidden !min-h-[2.75rem] !px-5 xl:inline-flex" onClick={() => track("membership_apply_click", { channel: "header" })}>
            {t("btn.becomeMember")}
          </ButtonLink>
          <Dialog.Root open={mobile} onOpenChange={setMobile}>
            <Dialog.Trigger className="inline-flex h-11 w-11 items-center justify-center rounded-[2px] border border-line text-navy xl:hidden" aria-label={t("nav.openMenu")}>
              <Menu size={22} aria-hidden />
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-[60] bg-navy-deep/60" />
              <Dialog.Content className="dark-surface fixed inset-0 z-[70] flex flex-col overflow-y-auto bg-navy-deep text-white" aria-describedby={undefined}>
                <Dialog.Title className="sr-only">{t("nav.menu")}</Dialog.Title>
                <div className="container-x flex h-20 flex-none items-center justify-between">
                  <Logo height={38} plate />
                  <Dialog.Close className="inline-flex h-11 w-11 items-center justify-center rounded-[2px] border border-white/30 text-white" aria-label={t("nav.closeMenu")}>
                    <X size={22} aria-hidden />
                  </Dialog.Close>
                </div>
                <nav aria-label={t("nav.primary")} className="container-x flex-1 pb-10 pt-4">
                  <ul className="space-y-1">
                    {nav.map((item) => (
                      <li key={item.id} className="border-b border-white/10 py-3">
                        {item.children ? (
                          <>
                            <p className="font-display text-xl font-bold text-white">{t(item.label)}</p>
                            <ul className="mt-2 grid gap-0.5 pl-0">
                              {item.children.map((c) => (
                                <li key={c.to}>
                                  <LLink to={c.to} className="block py-2 text-[1.02rem] text-white/80 no-underline hover:text-white">{t(c.label)}</LLink>
                                </li>
                              ))}
                            </ul>
                          </>
                        ) : (
                          <LLink to={item.to ?? ""} className="block font-display text-xl font-bold text-white no-underline">{t(item.label)}</LLink>
                        )}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-8 flex flex-wrap items-center gap-4">
                    <ButtonLink to="membership/apply" variant="red" arrow={false} onClick={() => track("membership_apply_click", { channel: "mobile_menu" })}>{t("btn.becomeMember")}</ButtonLink>
                    <LanguageSwitcher tone="dark" />
                  </div>
                </nav>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      </div>
    </header>
  );
}
