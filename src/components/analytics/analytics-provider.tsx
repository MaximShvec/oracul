"use client";

import { useEffect, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import {
  applyConsent,
  identify,
  readStoredConsent,
  setConsent,
} from "@/lib/analytics/client";
import { posthogKey } from "@/lib/analytics/config";
import { apiFetch, ensureMe } from "@/lib/api/browser";
import { useConsent } from "./use-consent";

function isStandalone(): boolean {
  return window.matchMedia("(display-mode: standalone)").matches;
}

export function AnalyticsProvider({ children }: { children: ReactNode }) {
  const t = useTranslations("analytics");
  const locale = useLocale();
  const consent = useConsent();
  const me = useQuery({ queryKey: ["me"], queryFn: ensureMe });

  useEffect(() => {
    applyConsent(readStoredConsent());
  }, []);

  const userId = me.data?.user.id;
  const profile = me.data?.profile;
  const completed = profile?.onboardingCompleted;
  const character = profile?.defaultCharacter ?? null;
  const sign = profile?.sunSign ?? null;
  const gender = profile?.gender ?? null;
  useEffect(() => {
    if (!userId || !completed || consent !== "granted") return;
    identify(userId, {
      locale,
      character,
      sign,
      gender,
      is_pwa: isStandalone(),
    });
  }, [userId, completed, consent, locale, character, sign, gender]);

  const installedKnown = profile?.pwaInstalled ?? true;
  useEffect(() => {
    if (!userId || installedKnown || !isStandalone()) return;
    // Для дашборда доли установивших: серверная отметка, не аналитика, поэтому согласие не нужно.
    void apiFetch("/api/v1/me", {
      method: "PATCH",
      body: JSON.stringify({ pwaInstalled: true }),
    }).catch(() => undefined);
  }, [userId, installedKnown]);

  const askConsent = Boolean(posthogKey) && consent === null;
  return (
    <>
      {children}
      {askConsent ? (
        <div
          role="dialog"
          aria-label={t("bannerTitle")}
          className="fixed inset-x-0 bottom-0 z-[60] mx-auto w-full rounded-t-3xl border-t border-gold/30 bg-velvet px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:w-[480px]"
        >
          <p className="text-base leading-snug text-candle">{t("bannerText")}</p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              className="min-h-12 flex-1 rounded-full border border-gold/30 px-4 text-candle"
              onClick={() => setConsent("denied")}
            >
              {t("decline")}
            </button>
            <button
              type="button"
              className="min-h-12 flex-1 rounded-full border border-gold/40 bg-bordeaux px-4 text-gold"
              onClick={() => setConsent("granted")}
            >
              {t("accept")}
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
