"use client";

import { useTranslations } from "next-intl";
import { assetUrl } from "@/lib/shared";
import { tarotFacePath, type DrawnCardView } from "@/lib/shared/tarot";

const assets = process.env.NEXT_PUBLIC_ASSETS_URL ?? "";

export function TarotLightbox({
  card,
  onClose,
}: {
  card: DrawnCardView;
  onClose: () => void;
}) {
  const t = useTranslations("tarot");
  const face = assetUrl(assets, tarotFacePath(card.cardId, 2));
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-background p-6"
      role="dialog"
      aria-modal="true"
      aria-label={card.name}
    >
      <button type="button" className="absolute inset-0" aria-label={t("close")} onClick={onClose} />
      <div className="relative flex max-h-full flex-col items-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={face}
          alt={card.name}
          className="max-h-[72dvh] w-auto rounded-card shadow-2xl"
          style={card.reversed ? { transform: "rotate(180deg)" } : undefined}
        />
        <p className="mt-4 text-center font-display text-xl text-gold">{card.name}</p>
        <p className="mt-1 text-center font-serif text-lg text-candle">
          {card.positionName}
          {card.reversed ? ` · ${t("reversed")}` : ""}
        </p>
        <button
          type="button"
          className="mt-4 min-h-12 rounded-full border border-gold/40 px-6 text-gold"
          onClick={onClose}
        >
          {t("close")}
        </button>
      </div>
    </div>
  );
}
