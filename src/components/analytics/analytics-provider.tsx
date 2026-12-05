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
          className="fixed inset-x-0 bottom-0 z-[60] mx-auto w-full px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:w-[480px]"
          style={{ animation: "sheet-up 600ms var(--ease-mystic) 800ms both" }}
        >
          <div className="surface rounded-3xl bg-background/85 px-5 pt-4 pb-4">
            <p className="font-display text-[0.62rem] tracking-[0.3em] text-gold/80 uppercase">
              {t("bannerTitle")}
            </p>
            <p className="mt-2 text-[0.9rem] leading-snug text-parchment/85">
              {t("bannerText")}
            </p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                className="btn btn-ghost min-h-11 flex-1 px-3"
                onClick={() => setConsent("denied")}
              >
                {t("decline")}
              </button>
              <button
                type="button"
                className="btn btn-primary min-h-11 flex-1 px-3"
                onClick={() => setConsent("granted")}
              >
                {t("accept")}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
