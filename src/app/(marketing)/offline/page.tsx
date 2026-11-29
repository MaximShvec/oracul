import type { Metadata } from "next";
import { ReloadButton } from "@/components/pwa/reload-button";
import { t } from "@/i18n";

export const metadata: Metadata = {
  title: t("offline.title"),
  robots: { index: false, follow: false },
};

export default function OfflinePage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-8 text-center">
      <p className="font-display text-xs tracking-[0.35em] text-gold/70">
        {t("home.title")}
      </p>
      <h1 className="mt-4 font-serif text-3xl text-candle">{t("offline.title")}</h1>
      <p className="mt-4 max-w-xs text-base leading-relaxed text-gold/80">
        {t("offline.lead")}
      </p>
      <ReloadButton label={t("offline.retry")} />
    </main>
  );
}
