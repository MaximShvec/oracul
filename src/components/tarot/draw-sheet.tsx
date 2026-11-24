"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { spreadIds, type SpreadId } from "@/lib/shared/tarot";

export function DrawSheet({
  open,
  busy,
  error,
  onClose,
  onDraw,
}: {
  open: boolean;
  busy: boolean;
  error: boolean;
  onClose: () => void;
  onDraw: (spread: SpreadId, question: string) => void;
}) {
  const t = useTranslations("tarot");
  const [spread, setSpread] = useState<SpreadId>("three_cards");
  const [question, setQuestion] = useState("");
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center">
      <button
        type="button"
        className="absolute inset-0 bg-background/70"
        aria-label={t("close")}
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="tarot-sheet-title"
        className="relative w-full rounded-t-3xl border-t border-gold/30 bg-background px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:w-[480px]"
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 id="tarot-sheet-title" className="font-display text-2xl text-gold">
            {t("sheetTitle")}
          </h2>
          <button type="button" className="min-h-11 px-3 text-base text-candle" onClick={onClose}>
            {t("close")}
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {spreadIds.map((id) => {
            const selected = spread === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={selected}
                className={`min-h-16 rounded-2xl border px-3 py-2 text-left ${
                  selected ? "border-gold bg-velvet text-gold" : "border-gold/30 text-candle"
                }`}
                onClick={() => setSpread(id)}
              >
                <span className="block font-display text-sm">{t(`spreads.${id}`)}</span>
                <span className="mt-1 block text-xs leading-snug text-candle/80">
                  {t(`spreadLeads.${id}`)}
                </span>
              </button>
            );
          })}
        </div>
        <label className="mt-4 block text-sm text-candle">
          {t("questionLabel")}
          <input
            value={question}
            maxLength={300}
            placeholder={t("questionPlaceholder")}
            onChange={(event) => setQuestion(event.target.value)}
            className="mt-2 min-h-12 w-full rounded-full border border-gold/30 bg-transparent px-4 text-base text-candle outline-none"
          />
        </label>
        {error ? <p className="mt-3 text-sm text-gold">{t("error")}</p> : null}
        <button
          type="button"
          disabled={busy}
          className="mt-4 min-h-12 w-full rounded-full border border-gold/40 bg-bordeaux text-base text-gold disabled:opacity-40"
          onClick={() => onDraw(spread, question.trim())}
        >
          {t("draw")}
        </button>
      </div>
    </div>
  );
}
