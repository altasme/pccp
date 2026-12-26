import { Head } from "vite-react-ssg";
import { useLocation } from "react-router-dom";
import { SEO } from "../content/site";
import { LOCALES, type Locale } from "../content/types";
import { localePath, splitPath } from "./locale";

type SeoProps = {
  locale: Locale;
  title: string;
  description: string;
  /** Path without the locale prefix, no trailing slash, "" for home. Defaults to the current route. */
  path?: string;
  image?: string;
  ogType?: "website" | "article";
  jsonLd?: object[];
  noindex?: boolean;
  /** Set false for pages that exist in one language only. */
  alternates?: boolean;
  published?: string;
  canonicalLocale?: Locale;
};

export const abs = (p: string) => `${SEO.siteUrl}${p.startsWith("/") ? p : `/${p}`}`;

/** Per-route, per-locale metadata: title, description, canonical, hreflang pairs plus x-default, Open Graph, Twitter, JSON-LD. */
/** `canonicalLocale`: for a page whose main text exists only in another language (an untranslated article), the canonical
 *  points at that language's version and the page drops out of the hreflang set, so search engines see one original. */
export function Seo({ locale, title, description, path, image, ogType = "website", jsonLd = [], noindex, alternates = true, published, canonicalLocale }: SeoProps) {
  const { pathname } = useLocation();
  const rest = path ?? splitPath(pathname).rest;
  const full = rest === "" ? title : `${title} | PCCP`;
  const canonical = abs(localePath(canonicalLocale ?? locale, rest));
  if (canonicalLocale && canonicalLocale !== locale) alternates = false;
  const img = abs(image ?? `/og/og-${locale}.png`);
  const hide = noindex || SEO.preview;
  return (
    <Head>
      <html lang={locale} />
      <title>{full}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={canonical} />
      {hide ? <meta name="robots" content="noindex, nofollow" /> : <meta name="robots" content="index, follow, max-image-preview:large" />}
      {alternates && LOCALES.map((l) => <link key={l} rel="alternate" hrefLang={l} href={abs(localePath(l, rest))} />)}
      {alternates && <link rel="alternate" hrefLang="x-default" href={abs(localePath("en", rest))} />}
      <meta property="og:site_name" content="Polish Chamber of Commerce in the Philippines" />
      <meta property="og:type" content={ogType} />
      <meta property="og:title" content={full} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonical} />
      <meta property="og:image" content={img} />
      <meta property="og:locale" content={locale === "pl" ? "pl_PL" : "en_PH"} />
      {alternates && <meta property="og:locale:alternate" content={locale === "pl" ? "en_PH" : "pl_PL"} />}
      {published && <meta property="article:published_time" content={published} />}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={full} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={img} />
      {jsonLd.map((o, i) => <script key={i} type="application/ld+json">{JSON.stringify(o)}</script>)}
    </Head>
  );
}
