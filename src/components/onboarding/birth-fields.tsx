"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { apiFetch } from "@/lib/api/browser";
import type { PlaceHit } from "@/lib/geo/geonames";

export type BirthFieldValues = {
  birthDate: string;
  birthTime: string;
  birthTimeKnown: boolean;
  placeLabel: string;
};

function Label({ text, children }: { text: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="font-display text-[0.62rem] tracking-[0.3em] text-gold/75 uppercase">
        {text}
      </span>
      <span className="mt-2 block">{children}</span>
    </label>
  );
}

function today(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function BirthFields<T extends BirthFieldValues>({
  dateLabel,
  timeLabel,
  unknownLabel,
  placeLabel,
  placePlaceholder,
  draft,
  onDraft,
  onPlace,
}: {
  dateLabel: string;
  timeLabel: string;
  unknownLabel: string;
  placeLabel: string;
  placePlaceholder: string;
  draft: T;
  onDraft: (draft: T) => void;
  onPlace: (place: PlaceHit | null) => void;
}) {
  const [query, setQuery] = useState(draft.placeLabel);
  const [hits, setHits] = useState<PlaceHit[]>([]);
  // Подпись выбранного города: по ней поиск не запускаем, иначе список откроется снова.
  const picked = useRef(draft.placeLabel);

  useEffect(() => {
    const text = query.trim();
    if (text.length < 2 || query === picked.current) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void apiFetch(`/api/v1/geo/search?q=${encodeURIComponent(text)}`, {
        signal: controller.signal,
      })
        .then(async (response) => {
          if (!response.ok) return [];
          return (await response.json()) as PlaceHit[];
        })
        .then((next) => setHits(next))
        .catch(() => undefined);
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  return (
    <div className="mt-7 space-y-5">
      <Label text={dateLabel}>
        <input
          type="date"
          required
          min="1900-01-01"
          max={today()}
          value={draft.birthDate}
          onChange={(event) => onDraft({ ...draft, birthDate: event.target.value })}
          className="field text-lg"
        />
      </Label>
      <div>
        <Label text={timeLabel}>
          <input
            type="time"
            value={draft.birthTime}
            onChange={(event) =>
              onDraft({ ...draft, birthTime: event.target.value, birthTimeKnown: true })
            }
            className="field text-lg"
          />
        </Label>
        <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-3 text-[0.95rem] text-parchment/80">
          <input
            type="checkbox"
            checked={!draft.birthTimeKnown}
            onChange={(event) =>
              onDraft({
                ...draft,
                birthTimeKnown: !event.target.checked,
                birthTime: event.target.checked ? "" : draft.birthTime,
              })
            }
            className="peer sr-only"
          />
          <span
            aria-hidden
            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors duration-300 peer-focus-visible:ring-2 peer-focus-visible:ring-gold/50 ${
              draft.birthTimeKnown ? "border-gold/35" : "border-[#f1d99a] bg-velvet"
            }`}
          >
            <span
              className={`h-2 w-2 rotate-45 bg-[#f1d99a] transition-transform duration-300 ${
                draft.birthTimeKnown ? "scale-0" : "scale-100"
              }`}
            />
          </span>
          {unknownLabel}
        </label>
      </div>
      <div className="relative">
        <Label text={placeLabel}>
          <input
            value={query}
            placeholder={placePlaceholder}
            autoComplete="off"
            onChange={(event) => {
              setQuery(event.target.value);
              onPlace(null);
              if (event.target.value.trim().length < 2) setHits([]);
            }}
            className="field text-lg"
          />
        </Label>
        {hits.length > 0 ? (
          <ul className="surface step-in mt-2 overflow-hidden rounded-2xl">
            {hits.map((hit) => (
              <li
                key={`${hit.lat},${hit.lon}`}
                className="border-b border-gold/10 last:border-0"
              >
                <button
                  type="button"
                  className="min-h-12 w-full px-4 text-left text-parchment"
                  onClick={() => {
                    picked.current = `${hit.name}, ${hit.country}`;
                    setQuery(picked.current);
                    setHits([]);
                    onPlace(hit);
                  }}
                >
                  {hit.name}
                  <span className="text-mist">
                    {hit.admin ? `, ${hit.admin}` : ""} · {hit.country}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}
