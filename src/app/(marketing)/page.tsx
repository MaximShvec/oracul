import { LegalLinks } from "@/components/legal/legal-links";
import { t } from "@/i18n";

export default function HomePage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <h1 className="text-gilded font-display text-[2.6rem] tracking-[0.18em] uppercase">
        {t("home.title")}
      </h1>
      <p className="mt-4 max-w-sm font-serif text-xl leading-snug text-parchment/80 italic">
        {t("home.lead")}
      </p>
      <LegalLinks className="mt-10 justify-center" />
    </main>
  );
}
