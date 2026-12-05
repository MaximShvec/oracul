import { getTranslations } from "next-intl/server";
import { CompatScreen } from "@/components/compat/compat-screen";
import { ScreenHeader } from "@/components/ui/screen-header";

export default async function CompatPage() {
  const t = await getTranslations("app");
  return (
    <main className="px-5 pb-10">
      <ScreenHeader
        eyebrow={t("brand")}
        title={t("compatTitle")}
        lead={t("compatLead")}
      />
      <CompatScreen />
    </main>
  );
}
