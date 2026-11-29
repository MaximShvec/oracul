"use client";

import { useSyncExternalStore } from "react";
import { getConsent, subscribeAnalytics } from "@/lib/analytics/client";
import type { Consent } from "@/lib/analytics/consent";

export function useConsent(): Consent | null {
  return useSyncExternalStore(subscribeAnalytics, getConsent, () => null);
}
