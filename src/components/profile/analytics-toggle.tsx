"use client";

import { useTranslations } from "next-intl";
import { setConsent } from "@/lib/analytics/client";
import { posthogKey } from "@/lib/analytics/config";
import { useConsent } from "@/components/analytics/use-consent";

export function AnalyticsToggle() {
  const t = useTranslations("analytics");
  const consent = useConsent();
  if (!posthogKey) return null;
  const on = consent === "granted";
  return (
    <section className="mt-10">
      <h2 className="font-display text-xl text-gold">{t("settingsTitle")}</h2>
      <p className="mt-2 text-base text-candle">{t("settingsLead")}</p>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        className={`mt-3 min-h-12 rounded-full border px-5 ${
          on ? "border-gold bg-velvet text-gold" : "border-gold/30 text-candle"
        }`}
        onClick={() => setConsent(on ? "denied" : "granted")}
      >
        {on ? t("on") : t("off")}
      </button>
    </section>
  );
}
