import { getTranslations } from "next-intl/server";
import { DreamJournal } from "@/components/dreams/dream-journal";
import { ScreenHeader } from "@/components/ui/screen-header";

export default async function DreamsPage() {
  const t = await getTranslations("app");
  return (
    <main className="px-5 pb-10">
      <ScreenHeader
        eyebrow={t("brand")}
        title={t("dreamsTitle")}
        lead={t("dreamsLead")}
      />
      <DreamJournal />
    </main>
  );
}
