import { useEffect } from "react";
import { Head } from "vite-react-ssg";
import { Logo } from "../../components/layout/Logo";
import { abs } from "../../lib/seo";
import { SEO } from "../../content/site";
import { detectLocale, localePath } from "../../lib/locale";

/**
 * "/" is a tiny language gate. Visitors are sent to their stored language, else Polish when their browser prefers it,
 * else English. Crawlers do not execute this and read the English canonical plus hreflang pairs instead.
 * (A server-side 302 by Accept-Language needs edge code; see HANDOVER section 9.)
 */
export function RootGate() {
  useEffect(() => { window.location.replace(localePath(detectLocale())); }, []);
  const hide = SEO.preview;
  return (
    <>
      <Head>
        <html lang="en" />
        <title>PCCP | Polish Chamber of Commerce in the Philippines</title>
        <meta name="description" content="Polish Chamber of Commerce in the Philippines. Polska Izba Handlowa na Filipinach." />
        <link rel="canonical" href={abs("/en/")} />
        <link rel="alternate" hrefLang="en" href={abs("/en/")} />
        <link rel="alternate" hrefLang="pl" href={abs("/pl/")} />
        <link rel="alternate" hrefLang="x-default" href={abs("/en/")} />
        <meta name="robots" content={hide ? "noindex, nofollow" : "index, follow"} />
        <meta property="og:title" content="PCCP | Polish Chamber of Commerce in the Philippines" />
        <meta property="og:image" content={abs("/og/og-en.png")} />
        <meta property="og:url" content={abs("/en/")} />
        <noscript>{`<meta http-equiv="refresh" content="0; url=/en/">`}</noscript>
      </Head>
      <main className="grid min-h-screen place-items-center bg-navy-deep px-6 text-center text-white">
        <div>
          <Logo height={56} plate />
          <p className="mt-8 font-display text-xl font-bold">Polish Chamber of Commerce in the Philippines</p>
          <p className="mt-1 text-white/70" lang="pl">Polska Izba Handlowa na Filipinach</p>
          <p className="mt-8 flex justify-center gap-4">
            <a className="btn btn-light" href="/en/" hrefLang="en" lang="en">English</a>
            <a className="btn btn-ghost-light" href="/pl/" hrefLang="pl" lang="pl">Polski</a>
          </p>
        </div>
      </main>
    </>
  );
}
