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
  onOpen: (index: number, origin: DOMRect) => void;
}) {
  const wide = cards.length <= 3;
  return (
    <div className="pb-2">
      {hint ? (
        <p className="shimmer pb-2 text-center font-display text-[0.65rem] tracking-[0.3em] text-gold uppercase">
          {hint}
        </p>
      ) : null}
      <div
        className={`flex gap-3 overflow-x-auto pt-1 pb-1 [scrollbar-width:none] ${
          wide ? "justify-center" : "px-1"
        }`}
      >
        {cards.map((card, index) => (
          <TarotCard
            key={`${card.position}-${card.cardId}`}
            card={card}
            index={index}
            faceUp={revealed[index] === true}
            wide={wide}
            onFlip={() => onReveal(index)}
            onOpen={(origin) => onOpen(index, origin)}
          />
        ))}
      </div>
    </div>
  );
}
