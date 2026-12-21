import { ExternalLink, Mail, MapPin, Phone } from "lucide-react";
import { useTranslation } from "react-i18next";
import { PageHero } from "../../components/sections/PageHero";
import { ButtonExternal } from "../../components/ui/Button";
import { InstagramIcon, LinkedInIcon } from "../../components/ui/Icons";
import { Reveal } from "../../components/ui/Reveal";
import { CONTACT, ORG } from "../../content/site";
import { track } from "../../lib/analytics";
import { contactSubject, mailto } from "../../lib/cta";
import { LLink, useLocale } from "../../lib/locale-context";
import { Seo } from "../../lib/seo";

export function Contact() {
  const { t } = useTranslation(["contact", "common", "seo"]);
  const locale = useLocale();
  const email = mailto(contactSubject(locale), t("mail.body"));
  const card = "flex h-full flex-col  border border-line bg-white p-8";
  const label = "text-sm font-semibold text-slate";
  const none = !CONTACT.email && !CONTACT.phone && !CONTACT.address && CONTACT.socials.length === 0;
  const maps = CONTACT.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(CONTACT.address.mapQuery)}` : null;
  return (
    <>
      <Seo locale={locale} title={t("seo:seo.contact.title")} description={t("seo:seo.contact.desc")} />
      <PageHero image="news/polish-community-gathering-in-manila/02" eyebrow={t("common:nav.contact")} title={t("title")} lede={t("lede")} crumbs={[{ label: t("common:nav.contact"), to: "contact" }]}>
        {email && CONTACT.email && <ButtonExternal href={email} variant="red" icon={<Mail size={18} aria-hidden />} onClick={() => track("contact_click", { channel: "email" })}>{t("email.cta")}</ButtonExternal>}
      </PageHero>
      <section className="section bg-warm">
        <div className="container-x">
          {none && <p className="text-lg text-slate">{t("noChannel")}</p>}
          <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {CONTACT.email && email && (
              <Reveal as="li"><div className={card}>
                <Mail aria-hidden className="text-red" /><p className={`${label} mt-5`}>{t("common:channels.email")}</p>
                <a href={email} className="mt-2 break-all font-display text-xl font-bold text-navy no-underline hover:text-red" onClick={() => track("contact_click", { channel: "email_card" })}>{CONTACT.email}</a>
              </div></Reveal>
            )}
            {CONTACT.address && (
              <Reveal as="li" delay={80}><div className={card}>
                <MapPin aria-hidden className="text-red" /><p className={`${label} mt-5`}>{t("common:channels.address")}</p>
                <address className="mt-2 text-lg not-italic text-navy">{CONTACT.address.lines.map((l) => <span key={l} className="block">{l}</span>)}</address>
                {maps && <a href={maps} target="_blank" rel="noopener noreferrer" className="link-arrow mt-5 self-start">{t("common:channels.openMap")}<ExternalLink size={14} aria-hidden /><span className="sr-only">({t("common:btn.openLink")})</span></a>}
              </div></Reveal>
            )}
            {CONTACT.phone && (
              <Reveal as="li" delay={120}><div className={card}>
                <Phone aria-hidden className="text-red" /><p className={`${label} mt-5`}>{t("common:channels.phone")}</p>
                <a href={`tel:${CONTACT.phone.replace(/[^+\d]/g, "")}`} className="mt-2 font-display text-2xl font-bold text-navy no-underline hover:text-red">{CONTACT.phone}</a>
              </div></Reveal>
            )}
            {CONTACT.socials.map((s, i) => (
              <Reveal as="li" key={s.platform} delay={160 + i * 60}><div className={card}>
                <span className="text-red">{s.platform === "linkedin" ? <LinkedInIcon size={24} /> : <InstagramIcon size={24} />}</span>
                <p className={`${label} mt-5`}>{t(`common:channels.${s.platform}`)}</p>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="link-arrow mt-3 self-start">{t("visit")} {t(`common:channels.${s.platform}`)}<ExternalLink size={14} aria-hidden /><span className="sr-only">({t("common:btn.openLink")})</span></a>
              </div></Reveal>
            ))}
          </ul>
          <div className="mt-10 grid gap-3 text-sm text-slate">
            <p>{t("noForm")}</p>
            <p>{t("common:channels.sensitive")}</p>
            <p><span className="font-semibold text-navy">{t("legal")}:</span> {ORG.name}. <LLink to="privacy" className="underline underline-offset-4 hover:text-red">{t("common:footer.privacy")}</LLink></p>
          </div>
        </div>
      </section>
    </>
  );
}
