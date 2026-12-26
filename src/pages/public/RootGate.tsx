import { useEffect } from "react";
import { Head } from "vite-react-ssg";
import { Logo } from "../../components/layout/Logo";
import { abs } from "../../lib/seo";
import { SEO } from "../../content/site";
import { detectLocale, localePath } from "../../lib/locale";

/**
 * "/" fallback. The Worker redirects "/" to /en/ or /pl/ before this page is served (worker/serve.ts). Where it is
 * served anyway, the browser picks the saved language, else the browser language, else English; crawlers read the
 * English canonical plus hreflang pairs.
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
      {/* Normally never seen: the server sends "/" straight to a language. If a host serves this file, it shows the
          same white logo screen as the first-visit curtain while the browser redirects. */}
      <main className="grid min-h-screen place-items-center bg-white px-6" aria-busy="true">
        <Logo height={56} />
      </main>
    </>
  );
}
