"use client";

import { useState, type CSSProperties } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { z } from "zod";
import { VeilLink } from "@/components/fx/veil";
import { ShareButton } from "@/components/share/share-button";
import { Icon } from "@/components/ui/icons";
import { Loader } from "@/components/ui/loader";
import { apiFetch } from "@/lib/api/browser";
import { readingListItemSchema, type ReadingListItem } from "@/lib/shared/tarot";
import { SpreadStrip } from "./spread-strip";
import { TarotLightbox, type CardFocus } from "./tarot-lightbox";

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
  const [focus, setFocus] = useState<CardFocus | null>(null);

  if (readings.isPending) {
    return <Loader text={t("loading")} className="mt-16" />;
  }
  if (readings.isError) {
    return (
      <button
        type="button"
        className="btn btn-ghost mt-8"
        onClick={() => {
          void readings.refetch();
        }}
      >
        {t("retry")}
      </button>
    );
  }
  if (readings.data.length === 0) {
    return (
      <div className="step-in mt-10 flex flex-col items-center text-center">
        <span className="text-gold/70">
          <Icon name="cards" className="h-14 w-14" strokeWidth={1} />
        </span>
        <p className="mt-4 max-w-xs font-serif text-xl text-parchment/75 italic">
          {t("historyEmpty")}
        </p>
        <VeilLink href="/chat?mode=tarot" className="btn btn-primary mt-6">
          {t("draw")}
        </VeilLink>
      </div>
    );
  }

  return (
    <div className="mt-8 space-y-5">
      {readings.data.map((reading, index) => {
        const when = new Intl.DateTimeFormat(locale, {
          dateStyle: "medium",
          timeStyle: "short",
        }).format(new Date(reading.createdAt));
        return (
          <article
            key={reading.readingId}
            className="rise-in surface rounded-3xl px-4 pt-4 pb-3"
            style={{ "--i": Math.min(index, 6) } as CSSProperties}
          >
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-gilded font-display text-lg">
                {t(`spreads.${reading.spread}`)}
              </h2>
              <p className="shrink-0 text-xs text-mist">{when}</p>
            </div>
            {reading.question ? (
              <p className="mt-1 font-serif text-lg leading-snug text-parchment/80 italic">
                «{reading.question}»
              </p>
            ) : null}
            <div className="mt-3">
              <SpreadStrip
                cards={reading.cards}
                revealed={reading.cards.map(() => true)}
                onReveal={() => undefined}
                onOpen={(cardIndex, origin) => {
                  const card = reading.cards[cardIndex];
                  if (card) setFocus({ card, origin });
                }}
              />
            </div>
            <ShareButton
              className="mt-1 flex justify-end"
              type="tarot"
              id={reading.readingId}
            />
          </article>
        );
      })}
      {focus ? <TarotLightbox focus={focus} onClose={() => setFocus(null)} /> : null}
    </div>
  );
}
