"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { z } from "zod";
import { apiFetch } from "@/lib/api/browser";
import { readingListItemSchema, type DrawnCardView, type ReadingListItem } from "@/lib/shared/tarot";
import { ShareButton } from "@/components/share/share-button";
import { SpreadStrip } from "./spread-strip";
import { TarotLightbox } from "./tarot-lightbox";

const listSchema = z.object({ readings: z.array(readingListItemSchema) });

async function loadReadings(): Promise<ReadingListItem[]> {
  const response = await apiFetch("/api/v1/tarot/readings");
  if (!response.ok) throw new Error(String(response.status));
  return listSchema.parse(await response.json()).readings;
}

export function TarotHistory() {
  const t = useTranslations("tarot");
  const locale = useLocale();
  const readings = useQuery({ queryKey: ["tarot-readings"], queryFn: loadReadings });
  const [focus, setFocus] = useState<DrawnCardView | null>(null);

  if (readings.isPending) {
    return <p className="mt-8 font-serif text-xl text-candle">{t("loading")}</p>;
  }
  if (readings.isError) {
    return (
      <button
        type="button"
        className="mt-8 min-h-12 rounded-full border border-gold/40 px-6 text-gold"
        onClick={() => {
          void readings.refetch();
        }}
      >
        {t("retry")}
      </button>
    );
  }
  if (readings.data.length === 0) {
    return <p className="mt-8 font-serif text-xl text-candle">{t("historyEmpty")}</p>;
  }

  return (
    <div className="mt-8 space-y-8">
      {readings.data.map((reading) => {
        const when = new Intl.DateTimeFormat(locale, {
          dateStyle: "medium",
          timeStyle: "short",
        }).format(new Date(reading.createdAt));
        return (
          <article key={reading.readingId}>
            <h2 className="font-display text-xl text-gold">{t(`spreads.${reading.spread}`)}</h2>
            <p className="mt-1 text-sm text-candle/80">{when}</p>
            {reading.question ? (
              <p className="mt-2 font-serif text-lg text-candle">{reading.question}</p>
            ) : null}
            <div className="mt-3">
              <SpreadStrip
                cards={reading.cards}
                revealed={reading.cards.map(() => true)}
                onReveal={() => undefined}
                onOpen={(index) => {
                  const card = reading.cards[index];
                  if (card) setFocus(card);
                }}
              />
            </div>
            <ShareButton className="mt-3" type="tarot" id={reading.readingId} />
          </article>
        );
      })}
      {focus ? <TarotLightbox card={focus} onClose={() => setFocus(null)} /> : null}
    </div>
  );
}
