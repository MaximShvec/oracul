"use client";

import { useTranslations } from "next-intl";
import { SectionTitle } from "@/components/ui/section-title";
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
      <SectionTitle>{t("settingsTitle")}</SectionTitle>
      <div className="mt-3 flex items-center gap-4">
        <p className="flex-1 text-[0.95rem] leading-snug text-parchment/75">
          {t("settingsLead")}
        </p>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-label={on ? t("on") : t("off")}
          className={`relative h-8 w-14 shrink-0 rounded-full border transition-colors duration-300 ${
            on ? "border-gold/70 bg-velvet" : "border-gold/25 bg-background/60"
          }`}
          onClick={() => setConsent(on ? "denied" : "granted")}
        >
          <span
            className={`absolute top-1/2 left-1 h-5.5 w-5.5 -translate-y-1/2 rounded-full transition-[transform,background] duration-300 ease-[var(--ease-mystic)] ${
              on
                ? "translate-x-6 bg-[#f1d99a] shadow-[0_0_12px_rgba(241,217,154,0.6)]"
                : "bg-mist/50"
            }`}
          />
        </button>
      </div>
    </section>
  );
}
