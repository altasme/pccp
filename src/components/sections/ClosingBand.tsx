import { useTranslation } from "react-i18next";
import { CONTACT } from "../../content/site";
import { contactSubject, mailto } from "../../lib/cta";
import { track } from "../../lib/analytics";
import { useLocale } from "../../lib/locale-context";
import { ButtonExternal, ButtonLink } from "../ui/Button";
import { Img } from "../ui/Img";
import { slotImage } from "../../lib/image";

/** The invitation that closes every page: a full-bleed photograph of the PCCP community under a navy scrim. */
export function ClosingBand() {
  const { t } = useTranslation(["home", "common"]);
  const locale = useLocale();
  const email = mailto(contactSubject(locale));
  return (
    <div className="relative isolate overflow-hidden border-b border-white/15">
      <Img k={slotImage("global.closing")} alt="" sizes="100vw" className="absolute inset-0 -z-10 h-full w-full object-cover object-[50%_35%]" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-navy-deep via-navy-deep/90 to-navy-deep/40" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-navy-deep/80 via-transparent to-transparent" />
      <div aria-hidden className="grain grain-static" />
      <div className="container-x relative py-[clamp(5.5rem,11vw,9.5rem)]">
        <div className="max-w-3xl">
          <h2 className="font-display text-[clamp(2.5rem,5.2vw,4.75rem)] font-extrabold leading-[1.02] tracking-[-0.035em] text-white">{t("home:cta.title")}</h2>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/90">{t("home:cta.body")}</p>
          <div className="cta-row mt-10 flex flex-wrap gap-3 sm:gap-4">
            <ButtonLink to="contact" variant="red">{t("common:btn.contactPccp")}</ButtonLink>
            {email && CONTACT.email && <ButtonExternal href={email} variant="ghost-light" onClick={() => track("contact_click", { channel: "email" })}>{CONTACT.email}</ButtonExternal>}
          </div>
        </div>
      </div>
    </div>
  );
}
