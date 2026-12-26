import { ExternalLink, Mail } from "lucide-react";
import { useTranslation } from "react-i18next";
import { PageHero } from "../../components/sections/PageHero";
import { ButtonExternal } from "../../components/ui/Button";
import { Reveal } from "../../components/ui/Reveal";
import { CONTACT, ORG } from "../../content/site";
import { track } from "../../lib/analytics";
import { contactSubject, mailto } from "../../lib/cta";
import { LLink, useLocale } from "../../lib/locale-context";
import { Seo } from "../../lib/seo";
import { slotImage } from "../../lib/image";

export function Contact() {
  const { t } = useTranslation(["contact", "common", "seo"]);
  const locale = useLocale();
  const email = mailto(contactSubject(locale), t("mail.body"));
  const none = !CONTACT.email && !CONTACT.phone && !CONTACT.address && CONTACT.socials.length === 0;
  const maps = CONTACT.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(CONTACT.address.mapQuery)}` : null;
  return (
    <>
      <Seo locale={locale} title={t("seo:seo.contact.title")} description={t("seo:seo.contact.desc")} />
      <PageHero image={slotImage("contact.hero")} eyebrow={t("common:nav.contact")} title={t("title")} lede={t("lede")} crumbs={[{ label: t("common:nav.contact"), to: "contact" }]}>
        {email && CONTACT.email && <ButtonExternal href={email} variant="red" icon={<Mail size={18} aria-hidden />} onClick={() => track("contact_click", { channel: "email" })}>{t("email.cta")}</ButtonExternal>}
      </PageHero>
      <section className="section bg-warm">
        <div className="container-x">
          {none && <p className="text-lg text-slate">{t("noChannel")}</p>}
          <div className="grid gap-14 lg:grid-cols-12 lg:gap-8">
            {CONTACT.email && email && (
              <Reveal className="lg:col-span-6">
                <p className="text-sm font-semibold text-slate">{t("common:channels.email")}</p>
                <a href={email} className="mt-3 block break-words font-display text-[clamp(2rem,4.4vw,3.6rem)] font-extrabold leading-[1.05] tracking-[-0.035em] text-navy no-underline decoration-red decoration-2 underline-offset-[0.18em] hover:underline" onClick={() => track("contact_click", { channel: "email_card" })}>{CONTACT.email}</a>
                <p className="mt-6 max-w-md text-slate">{t("noForm")}</p>
                <LLink to="membership/apply" className="link-arrow mt-4">{t("common:btn.applyMembership")}</LLink>
              </Reveal>
            )}
            <Reveal as="dl" delay={100} className="border-t-2 border-navy lg:col-span-5 lg:col-start-8">
              {CONTACT.address && (
                <div className="grid gap-2 border-b border-navy/15 py-6 sm:grid-cols-[8rem_1fr]">
                  <dt className="text-sm font-semibold text-slate">{t("common:channels.address")}</dt>
                  <dd>
                    <address className="text-lg not-italic text-navy">{CONTACT.address.lines.map((l) => <span key={l} className="block">{l}</span>)}</address>
                    {maps && <a href={maps} target="_blank" rel="noopener noreferrer" className="link-arrow mt-3">{t("common:channels.openMap")}<ExternalLink size={14} aria-hidden /><span className="sr-only">({t("common:btn.openLink")})</span></a>}
                  </dd>
                </div>
              )}
              {CONTACT.phone && (
                <div className="grid gap-2 border-b border-navy/15 py-6 sm:grid-cols-[8rem_1fr]">
                  <dt className="text-sm font-semibold text-slate">{t("common:channels.phone")}</dt>
                  <dd><a href={`tel:${CONTACT.phone.replace(/[^+\d]/g, "")}`} className="text-lg font-semibold text-navy no-underline hover:text-red">{CONTACT.phone}</a></dd>
                </div>
              )}
              {CONTACT.socials.map((s) => (
                <div key={s.platform} className="grid gap-2 border-b border-navy/15 py-6 sm:grid-cols-[8rem_1fr]">
                  <dt className="text-sm font-semibold text-slate">{t(`common:channels.${s.platform}`)}</dt>
                  <dd><a href={s.url} target="_blank" rel="noopener noreferrer" className="link-arrow">{t("visit")} {t(`common:channels.${s.platform}`)}<ExternalLink size={14} aria-hidden /><span className="sr-only">({t("common:btn.openLink")})</span></a></dd>
                </div>
              ))}
            </Reveal>
          </div>
          <div className="mt-16 grid gap-3 border-t border-navy/15 pt-6 text-sm text-slate">
            <p>{t("common:channels.sensitive")}</p>
            <p><span className="font-semibold text-navy">{t("legal")}:</span> {ORG.name}. <LLink to="privacy" className="underline underline-offset-4 hover:text-red">{t("common:footer.privacy")}</LLink></p>
          </div>
        </div>
      </section>
    </>
  );
}
