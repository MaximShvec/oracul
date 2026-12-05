import { getTranslations } from "next-intl/server";
import { NatalScreen } from "@/components/natal/natal-screen";
import { ScreenHeader } from "@/components/ui/screen-header";

export default async function ChartPage() {
  const t = await getTranslations("app");
  return (
    <main className="px-5 pb-10">
      <ScreenHeader eyebrow={t("brand")} title={t("chartTitle")} lead={t("chartLead")} />
      <NatalScreen />
    </main>
  );
}
