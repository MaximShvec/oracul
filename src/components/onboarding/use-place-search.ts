"use client";

import { useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/api/browser";
import { matchesPlace, type PlaceHit } from "@/lib/geo/geonames";

// Не чаще одного запроса в этот интервал: ищем прямо во время набора, но бережём квоту GeoNames.
const intervalMs = 300;
const cache = new Map<string, PlaceHit[]>();

export function usePlaceSearch(query: string, enabled: boolean): PlaceHit[] {
  const [result, setResult] = useState<{ key: string; hits: PlaceHit[] }>({
    key: "",
    hits: [],
  });
  const lastStart = useRef(0);
  const latest = useRef("");
  const key = query.trim().toLowerCase();
  const active = enabled && key.length >= 2;
  const cached = active ? cache.get(key) : undefined;

  useEffect(() => {
    latest.current = active ? key : "";
    if (!active) return;

    const show = (hits: PlaceHit[]) =>
      setResult((shown) => {
        const now = latest.current;
        // Ответ на «ca» годится и для «camp», но не должен затереть уже пришедший ответ на «cam».
        const stale =
          !now.startsWith(key) ||
          (now.startsWith(shown.key) && shown.key.length > key.length);
        return stale ? shown : { key, hits };
      });

    const load = async () => {
      lastStart.current = Date.now();
      const response = await apiFetch(`/api/v1/geo/search?q=${encodeURIComponent(key)}`);
      const hits = response.ok ? ((await response.json()) as PlaceHit[]) : [];
      if (response.ok) cache.set(key, hits);
      show(hits);
    };

    const known = cache.get(key);
    const wait = known ? 0 : Math.max(0, lastStart.current + intervalMs - Date.now());
    const timer = setTimeout(() => {
      if (known) show(known);
      else void load().catch(() => undefined);
    }, wait);
    return () => clearTimeout(timer);
  }, [active, key]);

  if (!active) return [];
  // Пока идёт запрос, сужаем прошлый список: подсказки отвечают на каждую букву.
  return cached ?? result.hits.filter((hit) => matchesPlace(hit, key));
}
