"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api/browser";
import type { PlaceHit } from "@/lib/geo/geonames";

export type BirthFieldValues = {
  birthDate: string;
  birthTime: string;
  birthTimeKnown: boolean;
  placeLabel: string;
};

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

  useEffect(() => {
    const text = query.trim();
    if (text.length < 2) return;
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
    <>
      <label className="mt-6 block text-sm text-gold/80">
        {dateLabel}
        <input
          type="date"
          required
          value={draft.birthDate}
          onChange={(event) => onDraft({ ...draft, birthDate: event.target.value })}
          className="mt-2 w-full rounded-control border border-gold/30 bg-transparent px-4 py-3 text-candle"
        />
      </label>
      <label className="mt-4 block text-sm text-gold/80">
        {timeLabel}
        <input
          type="time"
          value={draft.birthTime}
          disabled={!draft.birthTimeKnown}
          onChange={(event) =>
            onDraft({ ...draft, birthTime: event.target.value, birthTimeKnown: true })
          }
          className="mt-2 w-full rounded-control border border-gold/30 bg-transparent px-4 py-3 text-candle disabled:opacity-40"
        />
      </label>
      <label className="mt-3 flex min-h-12 items-center gap-3 text-candle">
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
        />
        {unknownLabel}
      </label>
      <label className="mt-4 block text-sm text-gold/80">
        {placeLabel}
        <input
          value={query}
          placeholder={placePlaceholder}
          autoComplete="off"
          onChange={(event) => {
            setQuery(event.target.value);
            onPlace(null);
            if (event.target.value.trim().length < 2) setHits([]);
          }}
          className="mt-2 w-full rounded-control border border-gold/30 bg-transparent px-4 py-3 text-candle"
        />
      </label>
      {hits.length > 0 ? (
        <ul className="mt-2 overflow-hidden rounded-control border border-gold/20 bg-velvet/40">
          {hits.map((hit) => (
            <li key={`${hit.lat},${hit.lon}`}>
              <button
                type="button"
                className="min-h-12 w-full px-4 text-left text-candle"
                onClick={() => {
                  setQuery(`${hit.name}, ${hit.country}`);
                  setHits([]);
                  onPlace(hit);
                }}
              >
                {hit.name}
                {hit.admin ? `, ${hit.admin}` : ""} · {hit.country}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}
