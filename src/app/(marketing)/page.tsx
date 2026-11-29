import { LegalLinks } from "@/components/legal/legal-links";
import { t } from "@/i18n";

export default function HomePage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <h1 className="font-display text-4xl tracking-[0.18em] text-gold">
        {t("home.title")}
      </h1>
      <p className="mt-4 max-w-sm text-base leading-relaxed text-candle">
        {t("home.lead")}
      </p>
      <LegalLinks className="mt-10 justify-center" />
    </main>
  );
}
