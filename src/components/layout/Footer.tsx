import { ArrowUp, Mail, MapPin } from "lucide-react";
import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { CONTACT, ORG } from "../../content/site";
import { mailto, contactSubject } from "../../lib/cta";
import { splitPath } from "../../lib/locale";
import { LLink, useLocale } from "../../lib/locale-context";
import { ButtonLink } from "../ui/Button";
import { Clocks } from "../sections/Clocks";
import { InstagramIcon, LinkedInIcon } from "../ui/Icons";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { Logo } from "./Logo";

export function Footer({ flags }: { flags: { hasHistory: boolean; hasLeadership: boolean } }) {
  const { t } = useTranslation(["common", "home"]);
  const locale = useLocale();
  const rest = splitPath(useLocation().pathname).rest;
  const onHome = rest === "" || rest === "contact" || rest === "privacy" || rest === "membership/apply";
  const email = mailto(contactSubject(locale));
  const year = 2026;
  const col = "text-[0.95rem] text-white/75 no-underline hover:text-white";
  const head = "mb-5 block text-base font-bold text-white";
  return (
    <footer className="dark-surface relative overflow-hidden bg-navy-deep text-white">
      {!onHome && (
        <div className="border-b border-white/15">
          <div className="container-x grid items-end gap-8 py-16 md:py-24 lg:grid-cols-[1.6fr_1fr]">
            <p className="font-display text-[clamp(2.2rem,4.8vw,4.4rem)] font-extrabold leading-[1.04] tracking-[-0.035em] text-white">{t("home:cta.title")}</p>
            <div className="flex lg:justify-end"><ButtonLink to="contact" variant="red">{t("btn.contactPccp")}</ButtonLink></div>
          </div>
        </div>
      )}
      <div className="container-x relative pb-8 pt-16 md:pt-20">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
          <div>
            <LLink to="" aria-label={t("brand.homeLabel")}><Logo height={46} plate /></LLink>
            <p className="mt-6 max-w-sm text-white/75">{t("brand.descriptor")}</p>
            <div className="mt-6 flex gap-3">
              {CONTACT.socials.map((s) => (
                <a key={s.platform} href={s.url} target="_blank" rel="noopener noreferrer" aria-label={`${t(`channels.${s.platform}`)} (${t("btn.openLink")})`} className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-white/40 text-white transition-colors hover:bg-white hover:text-navy">
                  {s.platform === "linkedin" ? <LinkedInIcon /> : <InstagramIcon />}
                </a>
              ))}
            </div>
          </div>
          <nav aria-label={t("footer.explore")}>
            <h2 className={head}>{t("footer.explore")}</h2>
            <ul className="space-y-2.5">
              <li><LLink to="about" className={col}>{t("nav.about")}</LLink></li>
              {flags.hasLeadership && <li><LLink to="about/leadership" className={col}>{t("nav.leadership")}</LLink></li>}
              <li><LLink to="trade-investment" className={col}>{t("nav.trade")}</LLink></li>
              <li><LLink to="events" className={col}>{t("nav.events")}</LLink></li>
              <li><LLink to="news" className={col}>{t("nav.news")}</LLink></li>
              <li><LLink to="contact" className={col}>{t("nav.contact")}</LLink></li>
            </ul>
          </nav>
          <nav aria-label={t("footer.membership")}>
            <h2 className={head}>{t("footer.membership")}</h2>
            <ul className="space-y-2.5">
              <li><LLink to="membership" className={col}>{t("nav.whyJoin")}</LLink></li>
              <li><LLink to="membership#corporate" className={col}>{t("nav.corporate")}</LLink></li>
              <li><LLink to="membership#individual" className={col}>{t("nav.individual")}</LLink></li>
              <li><LLink to="membership#institutional" className={col}>{t("nav.institutional")}</LLink></li>
              <li><LLink to="membership/apply" className={col}>{t("nav.apply")}</LLink></li>
            </ul>
          </nav>
          <div>
            <h2 className={head}>{t("footer.contact")}</h2>
            <ul className="space-y-3 text-[0.95rem] text-white/80">
              {CONTACT.email && email && (
                <li className="flex gap-3"><Mail size={18} aria-hidden className="mt-1 flex-none text-white/60" /><a href={email} className="break-all text-white no-underline hover:underline">{CONTACT.email}</a></li>
              )}
              {CONTACT.address && (
                <li className="flex gap-3"><MapPin size={18} aria-hidden className="mt-1 flex-none text-white/60" /><address className="not-italic">{CONTACT.address.lines.map((l) => <span key={l} className="block">{l}</span>)}</address></li>
              )}
            </ul>
            <Clocks className="mt-6" />
            <div className="mt-6"><LanguageSwitcher tone="dark" /></div>
          </div>
        </div>
        <div className="mt-14 flex flex-col gap-4 border-t border-white/15 pt-6 text-sm text-white/65 md:flex-row md:items-center md:justify-between">
          <p>{t("footer.rights", { year })}</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <LLink to="privacy" className="text-white/80 no-underline hover:text-white hover:underline">{t("footer.privacy")}</LLink>
            <span>{t("footer.credit")}</span>
            <a href="#top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="inline-flex items-center gap-1.5 text-white/80 no-underline hover:text-white">
              <ArrowUp size={16} aria-hidden />{t("btn.backToTop")}
            </a>
          </div>
        </div>
        <p className="sr-only">{ORG.name}</p>
      </div>
    </footer>
  );
}
