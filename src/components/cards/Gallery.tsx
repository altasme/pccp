import * as Dialog from "@radix-ui/react-dialog";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { NewsItem } from "../../content/types";
import { pickText, useLocale } from "../../lib/locale-context";
import { Img } from "../ui/Img";

/** Photo grid with an accessible lightbox (focus trap, Esc to close, arrow keys to move). */
export function Gallery({ images }: { images: NewsItem["images"] }) {
  const { t } = useTranslation("common");
  const locale = useLocale();
  const [index, setIndex] = useState<number | null>(null);
  const total = images.length;
  const go = (d: number) => setIndex((i) => (i === null ? i : (i + d + total) % total));
  const current = index === null ? null : images[index];
  return (
    <>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {images.map((im, i) => (
          <li key={im.key}>
            <button type="button" onClick={() => setIndex(i)} aria-label={t("gallery.open", { n: i + 1, total })} className="zoom block aspect-[4/3] w-full overflow-hidden rounded-lg bg-warm">
              <Img k={im.key} alt={pickText(im.alt, locale)} sizes="(min-width: 768px) 30vw, 50vw" prefer={480} className="h-full w-full object-cover" />
            </button>
          </li>
        ))}
      </ul>
      <Dialog.Root open={index !== null} onOpenChange={(o) => !o && setIndex(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[80] bg-navy-deep/90" />
          <Dialog.Content
            className="fixed inset-0 z-[90] flex flex-col items-center justify-center p-4 outline-none"
            aria-describedby={undefined}
            onKeyDown={(e) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }}
          >
            <Dialog.Title className="sr-only">{t("gallery.title")}</Dialog.Title>
            {current && (
              <div className="relative flex max-h-full max-w-6xl items-center justify-center">
                <Img k={current.key} alt={pickText(current.alt, locale)} sizes="100vw" prefer={1600} eager className="max-h-[82vh] w-auto rounded-lg object-contain" />
              </div>
            )}
            <div className="mt-4 flex items-center gap-4 text-white">
              <button type="button" onClick={() => go(-1)} aria-label={t("gallery.prev")} className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-white/40 hover:bg-white hover:text-navy"><ChevronLeft aria-hidden /></button>
              <span aria-live="polite" className="min-w-[5rem] text-center text-sm tabular-nums">{index === null ? "" : `${index + 1} / ${total}`}</span>
              <button type="button" onClick={() => go(1)} aria-label={t("gallery.next")} className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-white/40 hover:bg-white hover:text-navy"><ChevronRight aria-hidden /></button>
            </div>
            <Dialog.Close aria-label={t("btn.close")} className="absolute right-4 top-4 inline-flex h-12 w-12 items-center justify-center rounded-full border border-white/40 text-white hover:bg-white hover:text-navy"><X aria-hidden /></Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
