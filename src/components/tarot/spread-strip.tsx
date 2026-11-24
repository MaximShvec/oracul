"use client";

import type { DrawnCardView } from "@/lib/shared/tarot";
import { TarotCard } from "./tarot-card";

export function SpreadStrip({
  cards,
  revealed,
  hint,
  onReveal,
  onOpen,
}: {
  cards: DrawnCardView[];
  revealed: boolean[];
  hint?: string;
  onReveal: (index: number) => void;
  onOpen: (index: number) => void;
}) {
  const wide = cards.length <= 3;
  return (
    <div className="pb-2">
      {hint ? <p className="pb-2 text-center font-serif text-lg text-candle">{hint}</p> : null}
      <div className="flex gap-3 overflow-x-auto pb-1">
        {cards.map((card, index) => (
          <TarotCard
            key={`${card.position}-${card.cardId}`}
            card={card}
            faceUp={revealed[index] === true}
            wide={wide}
            onFlip={() => onReveal(index)}
            onOpen={() => onOpen(index)}
          />
        ))}
      </div>
    </div>
  );
}
