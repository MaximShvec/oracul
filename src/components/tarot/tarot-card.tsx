"use client";

import { useTranslations } from "next-intl";
import { assetUrl } from "@/lib/shared";
import { tarotBackPath, tarotFacePath, type DrawnCardView } from "@/lib/shared/tarot";

const assets = process.env.NEXT_PUBLIC_ASSETS_URL ?? "";

const hiddenFace = {
  backfaceVisibility: "hidden",
  WebkitBackfaceVisibility: "hidden",
} as const;

export function TarotCard({
  card,
  faceUp,
  wide,
  onFlip,
  onOpen,
}: {
  card: DrawnCardView;
  faceUp: boolean;
  wide: boolean;
  onFlip: () => void;
  onOpen: () => void;
}) {
  const t = useTranslations("tarot");
  const face = assetUrl(assets, tarotFacePath(card.cardId));
  const faceLarge = assetUrl(assets, tarotFacePath(card.cardId, 2));
  const back = assetUrl(assets, tarotBackPath());
  const backLarge = assetUrl(assets, tarotBackPath(2));
  const label = faceUp
    ? `${card.positionName}: ${card.name}${card.reversed ? `, ${t("reversed")}` : ""}`
    : `${card.positionName}. ${t("tapToOpen")}`;

  return (
    <figure className={`shrink-0 snap-start ${wide ? "w-28" : "w-[4.25rem]"}`}>
      <button
        type="button"
        aria-label={label}
        onClick={faceUp ? onOpen : onFlip}
        className="block w-full touch-manipulation [perspective:800px]"
      >
        <span
          className="relative block aspect-[4/7] w-full transition-transform duration-700 [transform-style:preserve-3d]"
          style={{ transform: faceUp ? "rotateY(180deg)" : "rotateY(0deg)" }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={back}
            srcSet={`${back} 1x, ${backLarge} 2x`}
            alt=""
            loading="lazy"
            decoding="async"
            draggable={false}
            className="absolute inset-0 h-full w-full rounded-md object-cover shadow-lg"
            style={hiddenFace}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={face}
            srcSet={`${face} 1x, ${faceLarge} 2x`}
            alt=""
            loading="lazy"
            decoding="async"
            draggable={false}
            className="absolute inset-0 h-full w-full rounded-md object-cover shadow-lg"
            style={{
              ...hiddenFace,
              transform: card.reversed ? "rotateY(180deg) rotate(180deg)" : "rotateY(180deg)",
            }}
          />
        </span>
      </button>
      <figcaption className="mt-1 line-clamp-2 text-center text-xs leading-tight text-candle">
        {faceUp ? card.name : card.positionName}
      </figcaption>
    </figure>
  );
}
