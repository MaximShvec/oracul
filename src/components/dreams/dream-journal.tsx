"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { apiFetch } from "@/lib/api/browser";
import { dreamListSchema, type DreamView } from "@/lib/shared/dreams";

async function loadDreams(): Promise<{ dreams: DreamView[]; recurring: { symbol: string; count: number }[] }> {
  const response = await apiFetch("/api/v1/dreams");
  if (!response.ok) throw new Error(String(response.status));
  return dreamListSchema.parse(await response.json());
}

export function DreamJournal() {
  const t = useTranslations("dreams");
  const locale = useLocale();
  const journal = useQuery({ queryKey: ["dreams"], queryFn: loadDreams });
  const [symbol, setSymbol] = useState<string | null>(null);

  if (journal.isPending) {
    return <p className="mt-8 font-serif text-xl text-candle">{t("loading")}</p>;
  }
  if (journal.isError) {
    return (
      <button
        type="button"
        className="mt-8 min-h-12 rounded-full border border-gold/40 px-6 text-gold"
        onClick={() => {
          void journal.refetch();
        }}
      >
        {t("retry")}
      </button>
    );
  }
  if (journal.data.dreams.length === 0) {
    return <p className="mt-8 font-serif text-xl text-candle">{t("empty")}</p>;
  }

  const visible = symbol
    ? journal.data.dreams.filter((dream) => dream.symbols.includes(symbol))
    : journal.data.dreams;
  const symbols = [...new Set(journal.data.dreams.flatMap((dream) => dream.symbols))];

  return (
    <div className="mt-8">
      {journal.data.recurring.length > 0 ? (
        <section>
          <h2 className="font-display text-xl text-gold">{t("recurring")}</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {journal.data.recurring.map((item) => (
              <li key={item.symbol}>
                <button
                  type="button"
                  aria-pressed={symbol === item.symbol}
                  className={`min-h-11 rounded-full border px-4 text-sm ${
                    symbol === item.symbol
                      ? "border-gold bg-velvet text-gold"
                      : "border-gold/30 text-candle"
                  }`}
                  onClick={() => setSymbol((current) => (current === item.symbol ? null : item.symbol))}
                >
                  {item.symbol.replaceAll("_", " ")} · {item.count}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <div className="mt-6 flex gap-2 overflow-x-auto pb-2">
        <button
          type="button"
          aria-pressed={symbol === null}
          className={`min-h-11 shrink-0 rounded-full border px-4 text-sm ${
            symbol === null ? "border-gold bg-velvet text-gold" : "border-gold/30 text-candle"
          }`}
          onClick={() => setSymbol(null)}
        >
          {t("all")}
        </button>
        {symbols.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={symbol === item}
            className={`min-h-11 shrink-0 rounded-full border px-4 text-sm ${
              symbol === item ? "border-gold bg-velvet text-gold" : "border-gold/30 text-candle"
            }`}
            onClick={() => setSymbol((current) => (current === item ? null : item))}
          >
            {item.replaceAll("_", " ")}
          </button>
        ))}
      </div>
      <ul className="mt-4 space-y-4">
        {visible.map((dream) => (
          <li key={dream.id} className="rounded-card border border-gold/20 px-4 py-3">
            <p className="text-sm text-candle/70">
              {new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(dream.createdAt))}
              {dream.mood ? ` · ${t(`mood.${dream.mood}` as "mood.fear")}` : ""}
            </p>
            <p className="mt-2 font-serif text-lg leading-snug text-candle">{dream.text}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
