import i18next, { type i18n } from "i18next";
import type { Locale } from "../content/types";

const files = import.meta.glob("./locales/*/*.json", { eager: true, import: "default" }) as Record<string, Record<string, unknown>>;
const resources: Record<string, Record<string, Record<string, unknown>>> = { en: {}, pl: {} };
for (const [path, data] of Object.entries(files)) {
  const m = path.match(/locales\/(en|pl)\/(.+)\.json$/);
  if (m) resources[m[1]][m[2]] = data;
}

export const NAMESPACES = Object.keys(resources.en);
const instances: Partial<Record<Locale, i18n>> = {};

/** One initialized instance per locale, so prerendering both locales in one process never cross-contaminates. */
export function getI18n(locale: Locale): i18n {
  let inst = instances[locale];
  if (!inst) {
    inst = i18next.createInstance();
    void inst.init({
      lng: locale,
      fallbackLng: "en",
      ns: NAMESPACES,
      defaultNS: "common",
      resources,
      interpolation: { escapeValue: false },
      react: { useSuspense: false },
      initAsync: false,
      saveMissing: import.meta.env.DEV,
      // A missing Polish key falls back to English and warns in development. It never renders a raw key.
      missingKeyHandler: (lngs, ns, key) => {
        if (import.meta.env.DEV) console.warn(`[i18n] missing ${lngs.join(",")}:${ns}:${key}`);
      },
    });
    instances[locale] = inst;
  }
  return inst;
}
/** Drops the cached instances so the next getI18n() sees resources changed by applyContent() (src/content/runtime.ts). */
export function resetI18n() {
  for (const k of Object.keys(instances) as Locale[]) delete instances[k];
}
export { resources };
