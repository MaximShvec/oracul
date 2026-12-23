import type { Metadata } from "next";
import { GuideCta, GuideList, GuidePage } from "@/components/guide/guide-page";
import { t } from "@/i18n";
import { dreamPages } from "@/lib/seo/content";
import { dreamCategories } from "@/lib/seo/parse";
import { dreamsHub } from "@/lib/seo/site";

export const metadata: Metadata = {
  title: `${t("guide.dreamsTitle")} — Oracul`,
  description: t("guide.dreamsLead"),
  alternates: { canonical: dreamsHub },
};

export default async function DreamsHubPage() {
  const pages = await dreamPages();
  return (
    <GuidePage
      title={t("guide.dreamsTitle")}
      lead={t("guide.dreamsLead")}
      trail={[{ name: t("guide.dreams"), path: dreamsHub }]}
    >
      {dreamCategories.map((category) => (
        <GuideList
          key={category}
          title={t(`guide.dreams.${category}`)}
          items={pages
            .filter((page) => page.category === category)
            .map((page) => ({ name: page.title, path: `${dreamsHub}/${page.slug}` }))}
        />
      ))}
      <GuideCta
        text={t("guide.dreamCta")}
        button={t("guide.dreamButton")}
        href="/sonhos"
      />
    </GuidePage>
  );
}
