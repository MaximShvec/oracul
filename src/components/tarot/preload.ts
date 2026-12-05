"use client";

import { useEffect } from "react";
import { assetUrl } from "@/lib/shared";
import { tarotBackPath, tarotFacePath } from "@/lib/shared/tarot";

const assets = process.env.NEXT_PUBLIC_ASSETS_URL ?? "";
const loaded = new Map<string, Promise<boolean>>();

export function cardFaceUrl(cardId: string, scale: 1 | 2 = 1): string {
  return assetUrl(assets, tarotFacePath(cardId, scale));
}

export function cardBackUrl(): string {
  return assetUrl(assets, tarotBackPath());
}

/** Загружает и декодирует картинку один раз; true — готова к показу без «проявления». */
export function preloadImage(url: string): Promise<boolean> {
  const existing = loaded.get(url);
  if (existing) return existing;
  const promise = new Promise<boolean>((resolve) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => {
      image
        .decode()
        .then(() => resolve(true))
        .catch(() => resolve(true));
    };
    image.onerror = () => {
      loaded.delete(url);
      resolve(false);
    };
    image.src = url;
  });
  loaded.set(url, promise);
  return promise;
}

export function preloadFaces(cardIds: string[]): Promise<boolean> {
  return Promise.all(cardIds.map((id) => preloadImage(cardFaceUrl(id)))).then((results) =>
    results.every(Boolean),
  );
}

/** Рубашка нужна в каждом раскладе: грузим её в фоне сразу после входа. */
export function useTarotPreload(enabled: boolean) {
  useEffect(() => {
    if (!enabled || !assets) return;
    const id = window.setTimeout(() => {
      void preloadImage(cardBackUrl());
    }, 2000);
    return () => window.clearTimeout(id);
  }, [enabled]);
}
