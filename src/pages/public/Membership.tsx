import { useTranslation } from "react-i18next";
import { useLoaderData } from "react-router-dom";
import { PageHero } from "../../components/sections/PageHero";
import { ButtonExternal, ButtonLink } from "../../components/ui/Button";
import { Placeholder } from "../../components/ui/Placeholder";
import { Reveal } from "../../components/ui/Reveal";
import { getMembership } from "../../content/getContent";
import { CONTACT, CTA } from "../../content/site";
import type { Localized, MembershipCategory } from "../../content/types";
import { track } from "../../lib/analytics";
import { applySubject, mailto } from "../../lib/cta";
import { LLink, pickAny, pickText, useLocale } from "../../lib/locale-context";
import { Seo } from "../../lib/seo";

type Data = { categories: MembershipCategory[]; benefits: Localized[] };
export async function loader(): Promise<Data> { return getMembership(); }

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="py-4">
      <h4 className="text-sm font-bold text-navy">{label}</h4>
      <div className="mt-2">{children}</div>
    </div>
  );
}

export function Membership() {
  const { categories, benefits } = useLoaderData() as Data;
  const { t } = useTranslation(["membership", "common", "seo"]);
  const locale = useLocale();
  return (
    <>
      <Seo locale={locale} title={t("seo:seo.membership.title")} description={t("seo:seo.membership.desc")} />
      <PageHero image="news/poland-philippines-it-business-summit-2025/05" eyebrow={t("common:nav.membership")} title={t("title")} lede={t("lede")} crumbs={[{ label: t("common:nav.membership"), to: "membership" }]}>
        <ButtonLink to="membership/apply" variant="red" onClick={() => track("membership_apply_click", { channel: "membership_hero" })}>{t("common:btn.applyMembership")}</ButtonLink>
      </PageHero>
      <section className="section">
        <div className="container-x grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
          <Reveal><h2 className="h2">{t("why.title")}</h2></Reveal>
          <Reveal delay={80}><p className="text-xl leading-relaxed text-slate">{t("why.body")}</p></Reveal>
        </div>
      </section>
      {benefits.length > 0 && (
        <section className="section-tight bg-navy-deep dark-surface" aria-labelledby="benefits">
          <div className="container-x">
            <Reveal><h2 id="benefits" className="h2 !text-[clamp(1.6rem,3vw,2.4rem)]">{t("benefits.title")}</h2><p className="lede mt-3">{t("benefits.note")}</p></Reveal>
            <ul className="mt-12 grid border-t border-white/25 md:grid-cols-2 md:gap-x-12">
              {benefits.map((b, i) => (
                <Reveal as="li" key={i} delay={i * 70} className="border-b border-white/15 py-7">
                  <span className="font-display text-[clamp(1.25rem,1.9vw,1.6rem)] font-bold leading-snug tracking-tight text-white">{pickText(b, locale)}</span>
                </Reveal>
              ))}
            </ul>
          </div>
        </section>
      )}
      <section className="section-tight bg-warm" aria-labelledby="cats">
        <div className="container-x">
          <h2 id="cats" className="sr-only">{t("cat.title")}</h2>
          {categories.map((c) => {
            const name = pickText(c.name, locale);
            const desc = pickAny(c.description, locale);
            const elig = pickAny(c.eligibility, locale);
            const fee = c.fee && c.feeVisible ? pickText(c.fee, locale) : null;
            const ph = <Placeholder id="PH-07" className="ph-flat"><LLink to="contact" className="link-arrow">{t("common:placeholder.contactForDetails")}</LLink></Placeholder>;
            return (
              <Reveal as="article" key={c.slug} className="grid gap-12 border-t-2 border-navy pt-10 lg:grid-cols-12 lg:gap-8">
                <div id={c.slug} className="scroll-mt-28 lg:col-span-5">
                  <h3 className="font-display text-[clamp(2.2rem,4vw,3.4rem)] font-extrabold leading-[1.04] tracking-[-0.035em] text-navy">{name}</h3>
                  {desc && <p className="mt-4 text-lg text-slate">{desc}</p>}
                  <div className="mt-9"><ButtonLink to="membership/apply" variant="red" onClick={() => track("membership_apply_click", { channel: "category", category: c.slug })}>{t("cat.apply")}</ButtonLink></div>
                </div>
                <div className="divide-y divide-navy/15 border-y border-navy/15 lg:col-span-6 lg:col-start-7">
                  <Field label={t("cat.eligibility")}>{elig ? <p className="text-slate">{elig}</p> : ph}</Field>
                  <Field label={t("cat.fee")}>{fee ? <p className="text-slate">{fee}</p> : ph}</Field>
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>
    </>
  );
}

export async function applyLoader(): Promise<Data> { return getMembership(); }
export function Apply() {
  const { categories } = useLoaderData() as Data;
  const { t } = useTranslation(["membership", "common", "seo"]);
  const locale = useLocale();
  const chosen = categories[0];
  const catName = pickText(chosen?.name, locale);
  const href = mailto(applySubject(locale, catName), t("apply.mailBody"));
  const form = CTA.externalApplicationForm;
  return (
    <>
      <Seo locale={locale} title={t("seo:seo.apply.title")} description={t("seo:seo.apply.desc")} />
      <PageHero eyebrow={t("common:nav.membership")} title={t("apply.title")} lede={t("apply.lede")} crumbs={[{ label: t("common:nav.membership"), to: "membership" }, { label: t("common:nav.apply"), to: "membership/apply" }]} />
      <section className="section bg-warm">
        <div className="container-x grid gap-14 lg:grid-cols-2 lg:gap-10">
          <Reveal className="border-t-2 border-navy pt-8">
            <h2 className="font-display text-[clamp(1.8rem,3vw,2.6rem)] font-extrabold leading-tight tracking-[-0.03em] text-navy">{t("apply.step2")}</h2>
            <p className="mt-4 max-w-md text-lg text-slate">{t("apply.step2b")}</p>
            <div className="mt-8">
              {href ? <ButtonExternal href={href} variant="red" onClick={() => track("membership_apply_click", { channel: "email", category: chosen?.slug ?? "" })}>{t("apply.emailCta")}</ButtonExternal> : <Placeholder id="PH-09">{t("apply.noEmail")}</Placeholder>}
            </div>
            {CONTACT.email && <p className="mt-4 break-all text-sm text-slate">{CONTACT.email}</p>}
          </Reveal>
          {form && (
            <Reveal delay={120} className="border-t-2 border-navy/30 pt-8">
              <h2 className="font-display text-[clamp(1.8rem,3vw,2.6rem)] font-extrabold leading-tight tracking-[-0.03em] text-navy">{t("apply.step3")}</h2>
              <p className="mt-4 max-w-md text-lg text-slate">{t("apply.step3b")}</p>
              <div className="mt-8"><ButtonExternal href={form} variant="outline" newTabLabel={t("common:btn.openLink")} onClick={() => track("membership_apply_click", { channel: "external_form", category: chosen?.slug ?? "" })}>{t("apply.formCta")}</ButtonExternal></div>
            </Reveal>
          )}
        </div>
        <div className="container-x mt-8 space-y-2 text-sm text-slate">
          <p>{t("common:channels.sensitive")}</p>
          <p><LLink to="privacy" className="underline underline-offset-4 hover:text-red">{t("apply.privacy")}</LLink></p>
        </div>
      </section>
    </>
  );
}
