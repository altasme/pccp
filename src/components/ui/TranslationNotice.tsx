import { Languages } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useLocale } from "../../lib/locale-context";

/** PH-13: shown to Polish visitors when a page falls back to English. */
export function TranslationNotice({ show = true }: { show?: boolean }) {
  const { t } = useTranslation("common");
  const locale = useLocale();
  if (locale !== "pl" || !show) return null;
  return (
    <div role="note" data-ph="PH-13" className="mb-8 flex items-start gap-3 rounded-lg border border-line bg-warm px-4 py-3 text-sm text-slate">
      <Languages size={18} aria-hidden className="mt-0.5 flex-none text-navy" />
      <p><span lang="en" className="sr-only">English: </span>{t("notice.untranslated")}</p>
    </div>
  );
}
