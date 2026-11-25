import { getTranslations } from "next-intl/server";
import { NatalScreen } from "@/components/natal/natal-screen";

export default async function ChartPage() {
  const t = await getTranslations("app");
  return (
    <main className="px-4 pt-8 pb-8">
      <p className="font-display text-xs tracking-[0.35em] text-gold/70">{t("brand")}</p>
      <h1 className="mt-3 font-display text-4xl text-gold">{t("chartTitle")}</h1>
      <p className="mt-3 max-w-sm font-serif text-xl leading-relaxed text-candle">
        {t("chartLead")}
      </p>
      <NatalScreen />
    </main>
  );
}
