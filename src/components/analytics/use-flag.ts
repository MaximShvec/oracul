"use client";

import { useSyncExternalStore } from "react";
import { isFlagOn, subscribeAnalytics } from "@/lib/analytics/client";

/** Feature flag PostHog. Пока аналитика выключена или флаги не загрузились — false. */
export function useFlag(name: string): boolean {
  return useSyncExternalStore(
    subscribeAnalytics,
    () => isFlagOn(name),
    () => false,
  );
}
