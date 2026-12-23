"use client";

import { useSyncExternalStore } from "react";
import { getConsent, subscribeAnalytics } from "@/lib/analytics/client";
import type { Consent } from "@/lib/analytics/consent";

/** undefined на сервере и до чтения cookie: иначе баннер попадает в HTML и мелькает у ответивших. */
export function useConsent(): Consent | null | undefined {
  return useSyncExternalStore(subscribeAnalytics, getConsent, () => undefined);
}
