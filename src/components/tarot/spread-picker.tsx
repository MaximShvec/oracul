"use client";

import { useState, type CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { Icon } from "@/components/ui/icons";
import { VelaCost } from "@/components/velas/vela-cost";
import { spreadIds, type SpreadId } from "@/lib/shared/tarot";
import { tarotCosts } from "@/lib/shared/velas";

const cardCount: Record<SpreadId, number> = {
  one_card: 1,
  three_cards: 3,
  love: 5,
  celtic_cross: 10,
};

/** Веер мини-карт: сколько карт в раскладе. */
function Fan({ count, active }: { count: number; active: boolean }) {
  const shown = Math.min(count, 5);
  const spread = shown === 1 ? 0 : 34 / (shown - 1);
  return (
    <span aria-hidden className="relative block h-10 w-16">
      {Array.from({ length: shown }, (_, index) => {
        const angle = shown === 1 ? 0 : -17 + index * spread;
        return (
          <span
            key={index}
            className={`absolute bottom-0 left-1/2 h-9 w-[1.35rem] origin-bottom rounded-[3px] border transition-all duration-500 ${
              active
                ? "border-gold/90 bg-gradient-to-b from-[#4a2470] to-[#2a1745]"
                : "border-gold/40 bg-velvet"
            }`}
            style={{
              transform: `translateX(-50%) rotate(${active ? angle * 1.25 : angle}deg)`,
              boxShadow: active ? "0 0 10px -2px rgba(201,162,75,0.6)" : undefined,
            }}
          />
        );
      })}
    </span>
  );
}

/** Выбор расклада — сцена в нижней панели чата вместо модального окна. */
export function SpreadPicker({
  busy,
  error,
  onBack,
  onDraw,
}: {
  busy: boolean;
  error: boolean;
  onBack: () => void;
  onDraw: (spread: SpreadId, question: string) => void;
}) {
  const t = useTranslations("tarot");
  const [spread, setSpread] = useState<SpreadId>("three_cards");
  const [question, setQuestion] = useState("");

  return (
    <div className="step-in">
      <div className="mb-3 flex items-center gap-2">
        <button
          type="button"
          aria-label={t("close")}
          className="-ml-2 flex h-11 w-11 items-center justify-center rounded-full text-parchment/80"
          onClick={onBack}
        >
          <Icon name="back" className="h-6 w-6" />
        </button>
        <h2 className="text-gilded font-display text-xl">{t("sheetTitle")}</h2>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        {spreadIds.map((id, index) => {
          const selected = spread === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={selected}
              className="option rise-in flex-col items-start gap-2 px-3.5 py-3"
              style={{ "--i": index } as CSSProperties}
              onClick={() => setSpread(id)}
            >
              <span className="flex w-full items-start justify-between">
                <Fan count={cardCount[id]} active={selected} />
                <VelaCost cost={tarotCosts[id]} />
              </span>
              <span className="font-display text-[0.8rem] tracking-wide text-[#f1d99a]">
                {t(`spreads.${id}`)}
              </span>
              <span className="text-xs leading-snug text-mist">
                {t(`spreadLeads.${id}`)}
              </span>
            </button>
          );
        })}
      </div>
      <input
        value={question}
        maxLength={300}
        aria-label={t("questionLabel")}
        placeholder={t("questionPlaceholder")}
        onChange={(event) => setQuestion(event.target.value)}
        className="field mt-3 rounded-full font-serif text-lg italic"
      />
      {error ? <p className="mt-2 text-sm text-candle">{t("error")}</p> : null}
      <button
        type="button"
        disabled={busy}
        className="btn btn-primary mt-3 w-full"
        onClick={() => onDraw(spread, question.trim())}
      >
        <Icon name="cards" className={`h-5 w-5 ${busy ? "shimmer" : ""}`} />
        {t("draw")}
      </button>
    </div>
  );
}
