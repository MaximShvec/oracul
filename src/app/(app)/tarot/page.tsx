import { getTranslations } from "next-intl/server";
import { TarotHistory } from "@/components/tarot/tarot-history";
import { ScreenHeader } from "@/components/ui/screen-header";

export default async function TarotPage() {
  const t = await getTranslations("app");
  return (
    <main className="px-5 pb-10">
      <ScreenHeader eyebrow={t("brand")} title={t("tarotTitle")} lead={t("tarotLead")} />
      <TarotHistory />
    </main>
  );
}
