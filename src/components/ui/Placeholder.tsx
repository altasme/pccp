import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

type Props = { id: string; children?: ReactNode; className?: string };

/** A visible, labelled placeholder. `id` is the registry key (PH-xx) so one grep finds every placeholder before launch. */
export function Placeholder({ id, children, className = "" }: Props) {
  const { t } = useTranslation("common");
  return (
    <div className={`ph ${className}`} data-ph={id}>
      <p className="ph-label">{t("placeholder.awaiting")}</p>
      {children ? <div className="mt-2 text-[0.95rem]">{children}</div> : null}
    </div>
  );
}
