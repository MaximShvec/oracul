import { getTranslations } from "next-intl/server";
import { AccountPanel } from "@/components/account/account-panel";
import { LegalLinks } from "@/components/legal/legal-links";
import { AnalyticsToggle } from "@/components/profile/analytics-toggle";
import { DeleteAccount } from "@/components/profile/delete-account";
import { MemoryPanel } from "@/components/profile/memory-panel";
import { ScreenHeader } from "@/components/ui/screen-header";

export default async function ProfilePage() {
  const t = await getTranslations("app");
  return (
    <main className="px-5 pb-10">
      <ScreenHeader eyebrow={t("brand")} title={t("profileTitle")} />
      <AccountPanel />
      <MemoryPanel />
      <AnalyticsToggle />
      <DeleteAccount />
      <LegalLinks className="mt-10" />
    </main>
  );
}
