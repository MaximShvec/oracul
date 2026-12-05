"use client";

import { useState, type CSSProperties } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { VeilLink } from "@/components/fx/veil";
import { Icon } from "@/components/ui/icons";
import { Loader } from "@/components/ui/loader";
import { SectionTitle } from "@/components/ui/section-title";
import { apiFetch } from "@/lib/api/browser";
import { dreamListSchema, type DreamView } from "@/lib/shared/dreams";

async function loadDreams(): Promise<{
  dreams: DreamView[];
  recurring: { symbol: string; count: number }[];
}> {
  const response = await apiFetch("/api/v1/dreams");
  if (!response.ok) throw new Error(String(response.status));
  return dreamListSchema.parse(await response.json());
}

export function DreamJournal() {
  const t = useTranslations("dreams");
  const chat = useTranslations("chat");
  const locale = useLocale();
  const journal = useQuery({ queryKey: ["dreams"], queryFn: loadDreams });
  const [symbol, setSymbol] = useState<string | null>(null);

  if (journal.isPending) {
    return <Loader text={t("loading")} className="mt-16" />;
  }
  if (journal.isError) {
    return (
      <button
        type="button"
        className="btn btn-ghost mt-8"
        onClick={() => {
          void journal.refetch();
        }}
      >
        {t("retry")}
      </button>
    );
  }
  if (journal.data.dreams.length === 0) {
    return (
      <div className="step-in mt-14 flex flex-col items-center text-center">
        <span className="text-gold/60">
          <Icon name="moon" className="h-12 w-12" strokeWidth={1} />
        </span>
        <p className="mt-4 max-w-xs font-serif text-xl leading-snug text-parchment/75 italic">
          {t("empty")}
        </p>
        <VeilLink href="/chat?mode=dream" className="btn btn-primary mt-6">
          {chat("dream")}
        </VeilLink>
      </div>
    );
  }

  const visible = symbol
    ? journal.data.dreams.filter((dream) => dream.symbols.includes(symbol))
    : journal.data.dreams;
  const symbols = [...new Set(journal.data.dreams.flatMap((dream) => dream.symbols))];
  const toggle = (item: string) =>
    setSymbol((current) => (current === item ? null : item));

  return (
    <div className="mt-8">
      {journal.data.recurring.length > 0 ? (
        <section className="mb-7">
          <SectionTitle>{t("recurring")}</SectionTitle>
          <ul className="mt-3 flex flex-wrap gap-2">
            {journal.data.recurring.map((item) => (
              <li key={item.symbol}>
                <button
                  type="button"
                  aria-pressed={symbol === item.symbol}
                  className="chip"
                  onClick={() => toggle(item.symbol)}
                >
                  {item.symbol.replaceAll("_", " ")}
                  <span className="font-display text-[0.65rem] text-gold/70">
                    {item.count}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-2 [mask-image:linear-gradient(to_right,black_85%,transparent)] [scrollbar-width:none]">
        <button
          type="button"
          aria-pressed={symbol === null}
          className="chip"
          onClick={() => setSymbol(null)}
        >
          {t("all")}
        </button>
        {symbols.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={symbol === item}
            className="chip"
            onClick={() => toggle(item)}
          >
            {item.replaceAll("_", " ")}
          </button>
        ))}
      </div>
      <ul className="relative mt-5 space-y-4 border-l border-gold/15 pl-5">
        {visible.map((dream, index) => (
          <li
            key={dream.id}
            className="rise-in relative"
            style={{ "--i": Math.min(index, 8) } as CSSProperties}
          >
            <span
              aria-hidden
              className="absolute top-1.5 -left-[1.6rem] h-2 w-2 rotate-45 border border-gold/60 bg-background"
            />
            <p className="font-display text-[0.62rem] tracking-[0.25em] text-gold/70 uppercase">
              {new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
                new Date(dream.createdAt),
              )}
              {dream.mood ? (
                <span className="text-mist">
                  {" "}
                  · {t(`mood.${dream.mood}` as "mood.fear")}
                </span>
              ) : null}
            </p>
            <p className="surface mt-2 rounded-2xl rounded-tl-md px-4 py-3 font-serif text-[1.15rem] leading-snug text-parchment/90">
              {dream.text}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
