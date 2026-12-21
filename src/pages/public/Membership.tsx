import { Check } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLoaderData, useSearchParams } from "react-router-dom";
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
    <div className="border-t border-line py-5 md:grid md:grid-cols-[10rem_1fr] md:gap-6">
      <h4 className="text-sm font-bold uppercase tracking-[0.12em] text-navy">{label}</h4>
      <div className="mt-2 md:mt-0">{children}</div>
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
      <PageHero eyebrow={t("common:nav.membership")} title={t("title")} lede={t("lede")} crumbs={[{ label: t("common:nav.membership"), to: "membership" }]}>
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
            <ul className="mt-10 grid gap-4 md:grid-cols-2">
              {benefits.map((b, i) => (
                <Reveal as="li" key={i} delay={i * 70} className="flex gap-4 rounded-xl border border-white/20 p-6">
                  <Check size={20} aria-hidden className="mt-1 flex-none text-gold" />
                  <span className="text-lg text-white">{pickText(b, locale)}</span>
                </Reveal>
              ))}
            </ul>
          </div>
        </section>
      )}
      <section className="section-tight bg-warm" aria-labelledby="cats">
        <div className="container-x">
          <h2 id="cats" className="sr-only">{t("cat.title")}</h2>
          <div className="grid gap-8">
            {categories.map((c, i) => {
              const name = pickText(c.name, locale);
              const desc = pickAny(c.description, locale);
              const elig = pickAny(c.eligibility, locale);
              const fee = c.fee && c.feeVisible ? pickText(c.fee, locale) : null;
              return (
                <Reveal as="article" key={c.slug} className="scroll-mt-28 rounded-xl border border-line bg-white p-8 md:p-12" delay={i * 60}>
                  <div id={c.slug} className="scroll-mt-28" />
                  <div className="flex flex-wrap items-start justify-between gap-6">
                    <div>
                      <p className="eyebrow">{String(i + 1).padStart(2, "0")}</p>
                      <h3 className="h2 mt-3 !text-[clamp(1.6rem,3vw,2.4rem)]">{name}</h3>
                    </div>
                    <ButtonLink to={`membership/apply?category=${c.slug}`} variant="outline" onClick={() => track("membership_apply_click", { channel: "category", category: c.slug })}>{t("cat.apply", { category: name })}</ButtonLink>
                  </div>
                  {desc && <p className="mt-6 text-xl text-navy">{desc}</p>}
                  <div className="mt-8">
                    <Field label={t("cat.eligibility")}>{elig ? <p className="text-slate">{elig}</p> : <Placeholder id="PH-07"><LLink to="contact" className="link-arrow">{t("common:placeholder.contactForDetails")}</LLink></Placeholder>}</Field>
                    <Field label={t("cat.fee")}>{fee ? <p className="text-slate">{fee}</p> : <Placeholder id="PH-07"><LLink to="contact" className="link-arrow">{t("common:placeholder.contactForDetails")}</LLink></Placeholder>}</Field>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>
      <section className="section-tight">
        <div className="container-x flex flex-wrap items-center justify-between gap-6">
          <div><h2 className="h2 !text-[clamp(1.6rem,3vw,2.4rem)]">{t("cta.title")}</h2><p className="lede mt-3">{t("cta.body")}</p></div>
          <ButtonLink to="membership/apply" variant="red">{t("common:btn.applyMembership")}</ButtonLink>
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
  const [params, setParams] = useSearchParams();
  const [slug, setSlug] = useState<string | undefined>(categories[0]?.slug);
  // Read ?category= after hydration so the prerendered HTML and the first client render match.
  useEffect(() => {
    const fromUrl = categories.find((c) => c.slug === params.get("category"))?.slug;
    if (fromUrl) setSlug(fromUrl);
  }, [categories, params]);
  const chosen = categories.find((c) => c.slug === slug) ?? categories[0];
  const catName = pickText(chosen?.name, locale);
  const href = mailto(applySubject(locale, catName), t("apply.mailBody", { category: catName }));
  const form = CTA.externalApplicationForm;
  const card = "rounded-xl border border-line bg-white p-8";
  const step = "font-display text-5xl font-extrabold leading-none tracking-tighter text-red";
  return (
    <>
      <Seo locale={locale} title={t("seo:seo.apply.title")} description={t("seo:seo.apply.desc")} />
      <PageHero eyebrow={t("common:nav.membership")} title={t("apply.title")} lede={t("apply.lede")} crumbs={[{ label: t("common:nav.membership"), to: "membership" }, { label: t("common:nav.apply"), to: "membership/apply" }]} />
      <section className="section bg-warm">
        <div className="container-x grid gap-6 lg:grid-cols-3">
          <Reveal className={card}>
            <p className={step}>1</p>
            <h2 className="h3 mt-5">{t("apply.step1")}</h2>
            <p className="mt-2 text-sm text-slate">{t("apply.step1b")}</p>
            <fieldset className="mt-6">
              <legend className="sr-only">{t("apply.category")}</legend>
              <div className="grid gap-2">
                {categories.map((c) => (
                  <label key={c.slug} className={`flex min-h-[3rem] cursor-pointer items-center gap-3 rounded-lg border-2 px-4 py-2 transition-colors ${slug === c.slug ? "border-navy bg-navy/5" : "border-line hover:border-slate/60"}`}>
                    <input type="radio" name="category" value={c.slug} checked={slug === c.slug} onChange={() => { setSlug(c.slug); setParams({ category: c.slug }, { replace: true }); }} className="h-4 w-4 accent-[#142b45]" />
                    <span className="font-semibold text-navy">{pickText(c.name, locale)}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </Reveal>
          <Reveal delay={90} className={card}>
            <p className={step}>2</p>
            <h2 className="h3 mt-5">{t("apply.step2")}</h2>
            <p className="mt-2 text-sm text-slate">{t("apply.step2b")}</p>
            <div className="mt-6">
              {href ? <ButtonExternal href={href} variant="red" onClick={() => track("membership_apply_click", { channel: "email", category: slug ?? "" })}>{t("apply.emailCta")}</ButtonExternal> : <Placeholder id="PH-09">{t("apply.noEmail")}</Placeholder>}
            </div>
            {CONTACT.email && <p className="mt-4 break-all text-sm text-slate">{CONTACT.email}</p>}
          </Reveal>
          {form && (
            <Reveal delay={180} className={card}>
              <p className={step}>3</p>
              <h2 className="h3 mt-5">{t("apply.step3")}</h2>
              <p className="mt-2 text-sm text-slate">{t("apply.step3b")}</p>
              <div className="mt-6"><ButtonExternal href={form} variant="outline" newTabLabel={t("common:btn.openLink")} onClick={() => track("membership_apply_click", { channel: "external_form", category: slug ?? "" })}>{t("apply.formCta")}</ButtonExternal></div>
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
