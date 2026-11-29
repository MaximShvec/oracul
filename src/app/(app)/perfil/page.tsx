import { getTranslations } from "next-intl/server";
import { AnalyticsToggle } from "@/components/profile/analytics-toggle";
import { MemoryPanel } from "@/components/profile/memory-panel";

export default async function ProfilePage() {
  const t = await getTranslations("app");
  return (
    <main className="px-6 pt-10 pb-8">
      <p className="font-display text-xs tracking-[0.35em] text-gold/70">{t("brand")}</p>
      <h1 className="mt-3 font-display text-4xl text-gold">{t("profileTitle")}</h1>
      <MemoryPanel />
      <AnalyticsToggle />
    </main>
  );
}
