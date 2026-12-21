import { useTranslation } from "react-i18next";
import { useLoaderData } from "react-router-dom";
import { PageHero } from "../../components/sections/PageHero";
import { ButtonExternal, ButtonLink } from "../../components/ui/Button";
import { Placeholder } from "../../components/ui/Placeholder";
import { Img } from "../../components/ui/Img";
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
      <PageHero image="gallery/launch-networking" eyebrow={t("common:nav.membership")} title={t("title")} lede={t("lede")} crumbs={[{ label: t("common:nav.membership"), to: "membership" }]}>
        <ButtonLink to="membership/apply" variant="red" onClick={() => track("membership_apply_click", { channel: "membership_hero" })}>{t("common:btn.applyMembership")}</ButtonLink>
      </PageHero>
      <section className="section">
        <div className="container-x grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
          <Reveal><h2 className="h2" style={{ fontSize: "clamp(2.2rem, 4vw, 3.6rem)" }}>{t("why.title")}</h2></Reveal>
          <Reveal delay={80}><p className="text-xl leading-relaxed text-slate">{t("why.body")}</p></Reveal>
        </div>
      </section>
      {benefits.length > 0 && (
        <section className="dark-surface relative isolate overflow-hidden bg-navy-deep text-white" aria-labelledby="benefits">
          <div className="grid lg:grid-cols-12">
            <div className="relative min-h-[20rem] overflow-hidden lg:col-span-5 lg:min-h-full">
              <Img k="news/celebrating-the-launch-of-the-polish-chamber-of-commerce-in-the-philippines-pccp/03" alt="" sizes="(min-width: 1024px) 42vw, 100vw" className="absolute inset-0 h-full w-full object-cover object-[60%_40%]" />
            </div>
            <div className="px-[clamp(1.5rem,5vw,6rem)] py-[clamp(4rem,8vw,7rem)] lg:col-span-7">
              <Reveal>
                <h2 id="benefits" className="font-display text-[clamp(2rem,3.6vw,3.2rem)] font-extrabold leading-[1.05] tracking-[-0.03em] text-white">{t("benefits.title")}</h2>
                <p className="mt-4 max-w-xl text-white/75">{t("benefits.note")}</p>
              </Reveal>
              <ol className="mt-10 border-t border-white/25">
                {benefits.map((b, i) => (
                  <Reveal as="li" key={i} delay={i * 70} className="grid grid-cols-[3rem_1fr] gap-4 border-b border-white/15 py-6">
                    <span className="pt-1 font-display text-base font-bold tabular-nums text-white/60">{String(i + 1).padStart(2, "0")}</span>
                    <span className="font-display text-[clamp(1.2rem,1.8vw,1.5rem)] font-bold leading-snug tracking-tight text-white">{pickText(b, locale)}</span>
                  </Reveal>
                ))}
              </ol>
            </div>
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
                  {/* The page title already says Membership, so the panel leads with who it is for. */}
                  <h3 className="font-display text-[clamp(2.2rem,4vw,3.4rem)] font-extrabold leading-[1.04] tracking-[-0.035em] text-navy">{desc ?? name}</h3>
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
      <section className="section" aria-labelledby="steps">
        <div className="container-x">
          <Reveal><h2 id="steps" className="h2" style={{ fontSize: "clamp(1.9rem, 3.2vw, 2.8rem)" }}>{t("steps.title")}</h2></Reveal>
          <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
            {[0, 1, 2].map((i) => (
              <Reveal as="li" key={i} delay={i * 90} className="border-t-2 border-navy pt-6">
                <span className="font-display text-lg font-bold tabular-nums text-red">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-3 font-display text-2xl font-extrabold tracking-[-0.02em] text-navy">{t(`steps.items.${i}.title`)}</h3>
                <p className="mt-3 text-lg text-slate">{t(`steps.items.${i}.body`)}</p>
              </Reveal>
            ))}
          </ol>
          <div className="mt-12"><ButtonLink to="membership/apply" variant="red" onClick={() => track("membership_apply_click", { channel: "membership_steps" })}>{t("common:btn.applyMembership")}</ButtonLink></div>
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
  const href = mailto(applySubject(locale), t("apply.mailBody"));
  const form = CTA.externalApplicationForm;
  return (
    <>
      <Seo locale={locale} title={t("seo:seo.apply.title")} description={t("seo:seo.apply.desc")} />
      <PageHero image="gallery/launch-conversation" eyebrow={t("common:nav.membership")} title={t("apply.title")} lede={t("apply.lede")} crumbs={[{ label: t("common:nav.membership"), to: "membership" }, { label: t("common:nav.apply"), to: "membership/apply" }]} />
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
            <Reveal delay={120} className="border-t-2 border-navy pt-8">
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
