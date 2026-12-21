"use client";

import type { CSSProperties } from "react";
import { useTranslations } from "next-intl";
import type { DrawnCardView } from "@/lib/shared/tarot";
import { CardPlate } from "./card-plate";
import { cardBackUrl, cardFaceUrl } from "./preload";

const hiddenFace = {
  backfaceVisibility: "hidden",
  WebkitBackfaceVisibility: "hidden",
} as const;

export function TarotCard({
  card,
  faceUp,
  wide,
  index = 0,
  onFlip,
  onOpen,
}: {
  card: DrawnCardView;
  faceUp: boolean;
  wide: boolean;
  index?: number;
  onFlip: () => void;
  onOpen: (origin: DOMRect) => void;
}) {
  const t = useTranslations("tarot");
  const label = faceUp
    ? `${card.positionName}: ${card.name}${card.reversed ? `, ${t("reversed")}` : ""}`
    : `${card.positionName}. ${t("tapToOpen")}`;

  return (
    <figure
      className={`card-deal shrink-0 snap-start ${wide ? "w-[min(6.5rem,calc((100%-1.5rem)/3))]" : "w-[4.5rem]"}`}
      style={{ "--i": index } as CSSProperties}
    >
      <button
        type="button"
        aria-label={label}
        onClick={(event) => {
          if (faceUp) onOpen(event.currentTarget.getBoundingClientRect());
          else onFlip();
        }}
        className="block w-full touch-manipulation [perspective:900px]"
      >
        <span
          className="relative block aspect-[4/7] w-full transition-transform duration-[900ms] ease-[cubic-bezier(0.3,1.3,0.5,1)] [transform-style:preserve-3d]"
          style={{ transform: faceUp ? "rotateY(180deg)" : "rotateY(0deg)" }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={cardBackUrl()}
            alt=""
            decoding="async"
            draggable={false}
            className="absolute inset-0 h-full w-full rounded-lg object-cover shadow-[0_0_0_1px_rgba(201,162,75,0.45),0_10px_24px_-8px_rgba(0,0,0,0.9)]"
            style={hiddenFace}
          />
          <span
            className="absolute inset-0 overflow-hidden rounded-lg shadow-[0_0_0_1px_rgba(217,182,100,0.7),0_0_22px_-4px_rgba(201,162,75,0.55)]"
            style={{ ...hiddenFace, transform: "rotateY(180deg)" }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={cardFaceUrl(card.cardId)}
              alt=""
              decoding="async"
              draggable={false}
              className="h-full w-full object-cover"
              style={card.reversed ? { transform: "rotate(180deg)" } : undefined}
            />
            <span className="card-patina" />
            <CardPlate reversed={card.reversed} />
            {faceUp && <span className="card-glint" />}
          </span>
        </span>
      </button>
      <figcaption
        className={`mt-1.5 line-clamp-2 text-center leading-tight ${
          faceUp
            ? "font-serif text-[0.95rem] text-parchment/90"
            : "font-display text-[0.6rem] tracking-[0.12em] text-gold/80 uppercase"
        }`}
      >
        {faceUp ? card.name : card.positionName}
      </figcaption>
    </figure>
  );
}
