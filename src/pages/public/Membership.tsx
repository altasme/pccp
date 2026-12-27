import { feeOf, text as formText, typeOptions } from "../../lib/form-schema";
import { PAYMENT } from "../../content/site";
import { formatMoney } from "../../lib/format";
import { currentForm } from "../../content/runtime";
import { MembershipForm } from "../../components/forms/MembershipForm";
import { useTranslation } from "react-i18next";
import { useLoaderData } from "react-router-dom";
import { PageHero } from "../../components/sections/PageHero";
import { ButtonLink } from "../../components/ui/Button";
import { Img } from "../../components/ui/Img";
import { Reveal } from "../../components/ui/Reveal";
import { getMembership } from "../../content/getContent";
import { CONTACT } from "../../content/site";
import type { Localized, MembershipCategory } from "../../content/types";
import { track } from "../../lib/analytics";
import { applySubject, mailto } from "../../lib/cta";
import { pickAny, pickText, useLocale } from "../../lib/locale-context";
import { Seo } from "../../lib/seo";
import { slotImage } from "../../lib/image";

type Data = { categories: MembershipCategory[]; benefits: Localized[] };
export async function loader(): Promise<Data> { return getMembership(); }


export function Membership() {
  const { categories, benefits } = useLoaderData() as Data;
  const { t } = useTranslation(["membership", "common", "seo"]);
  const locale = useLocale();
  return (
    <>
      <Seo locale={locale} title={t("seo:seo.membership.title")} description={t("seo:seo.membership.desc")} />
      <PageHero image={slotImage("membership.hero")} eyebrow={t("common:nav.membership")} title={t("title")} lede={t("lede")} crumbs={[{ label: t("common:nav.membership"), to: "membership" }]}>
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
              <Img k={slotImage("membership.benefits")} alt="" sizes="(min-width: 1024px) 42vw, 100vw" className="absolute inset-0 h-full w-full object-cover object-[60%_40%]" />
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
          {categories.slice(0, 1).map((c) => {
            const elig = pickAny(c.eligibility, locale);
            // The amount comes from the published application form, so the page always shows the fee actually charged.
            const fee = c.feeVisible ? formatMoney(feeOf(currentForm().definition), PAYMENT.currency, locale) : null;
            return (
              <Reveal as="article" key={c.slug} className="grid gap-12 border-t-2 border-navy pt-10 lg:grid-cols-12 lg:gap-8">
                <div className="lg:col-span-5">
                  <h2 id="cats" className="font-display text-[clamp(2.2rem,4vw,3.4rem)] font-extrabold leading-[1.04] tracking-[-0.035em] text-navy">{t("cat.title")}</h2>
                  <p className="mt-5 max-w-md text-lg text-slate">{t("cat.lede")}</p>
                  {fee && (
                    <p className="mt-8">
                      <span className="block text-sm font-semibold text-slate">{t("cat.fee")}</span>
                      <span className="mt-1 block font-display text-[clamp(2.2rem,3.6vw,3rem)] font-extrabold leading-none tracking-[-0.02em] tabular-nums text-navy">{fee}</span>
                    </p>
                  )}
                  <div className="mt-8"><ButtonLink to="membership/apply" variant="red" onClick={() => track("membership_apply_click", { channel: "membership_types" })}>{t("common:btn.applyMembership")}</ButtonLink></div>
                </div>
                <div className="lg:col-span-6 lg:col-start-7">
                  <ul className="divide-y divide-navy/15 border-y border-navy/15">
                    {typeOptions(currentForm().definition).map((ty, i) => (
                      <li key={ty.id} id={ty.id} className="grid scroll-mt-28 grid-cols-[2.75rem_1fr] gap-4 py-6">
                        <span className="pt-1 font-display text-lg font-extrabold tabular-nums text-red">{String(i + 1).padStart(2, "0")}</span>
                        <span>
                          <span className="block font-display text-[clamp(1.4rem,2.2vw,1.85rem)] font-extrabold leading-tight tracking-[-0.02em] text-navy">{formText(ty.label, locale)}</span>
                          {ty.description && <span className="mt-1 block text-lg text-slate">{formText(ty.description, locale)}</span>}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {elig && (
                    <div className="mt-10">
                      <h3 className="font-display text-xl font-extrabold tracking-[-0.02em] text-navy">{t("cat.eligibility")}</h3>
                      <div className="mt-4 space-y-3 text-lg text-ink">{String(elig).split(/\n+/).filter(Boolean).map((e) => <p key={e}>{e}</p>)}</div>
                    </div>
                  )}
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
  const { t } = useTranslation(["membership", "common", "seo"]);
  const locale = useLocale();
  const href = mailto(applySubject(locale), t("apply.mailBody"));
  return (
    <>
      <Seo locale={locale} title={t("seo:seo.apply.title")} description={t("seo:seo.apply.desc")} />
      <PageHero image={slotImage("apply.hero")} eyebrow={t("common:nav.membership")} title={t("apply.title")} lede={t("apply.lede")} crumbs={[{ label: t("common:nav.membership"), to: "membership" }, { label: t("common:nav.apply"), to: "membership/apply" }]} />
      <section className="section bg-warm">
        <div className="container-x">
          <MembershipForm emailHref={href} email={CONTACT.email} />
          <p className="mt-10 max-w-2xl text-sm text-slate">{t("common:channels.sensitive")}</p>
        </div>
      </section>
    </>
  );
}
