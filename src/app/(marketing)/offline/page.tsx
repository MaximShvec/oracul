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
      <p className="font-display text-[0.68rem] tracking-[0.4em] text-gold/75 uppercase">
        {t("home.title")}
      </p>
      <h1 className="text-gilded mt-4 font-display text-3xl">{t("offline.title")}</h1>
      <p className="mt-4 max-w-xs font-serif text-xl leading-snug text-parchment/80 italic">
        {t("offline.lead")}
      </p>
      <ReloadButton label={t("offline.retry")} />
    </main>
  );
}
