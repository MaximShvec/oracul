"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { SmokeEdge } from "@/components/fx/smoke";
import { Icon } from "@/components/ui/icons";
import { Ornament } from "@/components/ui/ornament";
import { Portrait } from "@/components/ui/portrait";
import { characters, type CharacterId } from "@/lib/shared";
import { HistoryLines, type ChatRow } from "./messages";

export const SHEET_MS = 520;
const DRAG_CLOSE_PX = 90;

/** Полная переписка: панель выезжает снизу, сверху медальон персонажа и дымная кромка. */
export function HistorySheet({
  rows,
  characterId,
  closing,
  onClose,
}: {
  rows: ChatRow[];
  characterId: CharacterId;
  closing: boolean;
  onClose: () => void;
}) {
  const t = useTranslations("chat");
  const sheet = useRef<HTMLElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const drag = useRef<number | null>(null);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [rows]);

  return (
    <div className="absolute inset-0 z-30">
      <button
        type="button"
        aria-label={t("closeHistory")}
        className="absolute inset-0"
        onClick={onClose}
      />
      <section
        ref={sheet}
        role="dialog"
        aria-modal="true"
        aria-label={t("history")}
        className="absolute inset-x-0 top-[11%] bottom-0 flex flex-col rounded-t-[2rem]"
        style={{
          animation: `${closing ? "sheet-down" : "sheet-up"} ${SHEET_MS}ms var(--ease-mystic) both`,
          background:
            "linear-gradient(180deg, rgba(48,26,78,0.94) 0%, rgba(20,15,42,0.98) 18%, #0e0b1f 60%)",
          boxShadow: "0 -1px 0 rgba(217,182,100,0.4), 0 -40px 80px -30px rgba(0,0,0,0.9)",
        }}
      >
        <SmokeEdge className="inset-x-0 -top-16 h-32" />
        <header
          className="relative flex touch-none flex-col items-center pb-1"
          onTouchStart={(event) => {
            drag.current = event.touches[0]?.clientY ?? null;
            if (sheet.current) sheet.current.style.transition = "none";
          }}
          onTouchMove={(event) => {
            if (drag.current === null || !sheet.current) return;
            const dy = Math.max(0, (event.touches[0]?.clientY ?? 0) - drag.current);
            sheet.current.style.translate = `0 ${dy}px`;
          }}
          onTouchEnd={(event) => {
            const start = drag.current;
            drag.current = null;
            const node = sheet.current;
            if (start === null || !node) return;
            const dy = (event.changedTouches[0]?.clientY ?? start) - start;
            node.style.transition = "translate 300ms var(--ease-mystic)";
            if (dy > DRAG_CLOSE_PX) {
              onClose();
              return;
            }
            node.style.translate = "";
          }}
        >
          <div
            className="-mt-10"
            style={{ animation: "medallion-in 700ms var(--ease-mystic) 160ms both" }}
          >
            <Portrait characterId={characterId} className="h-[4.75rem] w-[4.75rem]" />
          </div>
          <p className="text-gilded mt-2.5 font-display text-xl tracking-wide">
            {characters[characterId].name}
          </p>
          <p className="mt-0.5 font-display text-[0.6rem] tracking-[0.4em] text-gold/60 uppercase">
            {t("history")}
          </p>
          <button
            type="button"
            aria-label={t("closeHistory")}
            className="absolute top-3 right-3 flex h-11 w-11 items-center justify-center rounded-full text-parchment/70"
            onClick={onClose}
          >
            <Icon name="chevronDown" className="h-6 w-6" />
          </button>
        </header>
        <Ornament className="mx-auto mt-2 max-w-[70%]" />
        <div
          ref={scroller}
          className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 pt-5 pb-10 [scrollbar-width:none] [mask-image:linear-gradient(to_bottom,transparent,black_28px)]"
        >
          <HistoryLines rows={rows} characterId={characterId} />
        </div>
      </section>
    </div>
  );
}
