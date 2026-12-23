import type { Metadata } from "next";
import { GuideCta, GuideList, GuidePage } from "@/components/guide/guide-page";
import { t } from "@/i18n";
import { cardPages } from "@/lib/seo/content";
import { cardsHub } from "@/lib/seo/site";
import { SUITS } from "@/lib/tarot/ids";
import { suitNames } from "@/lib/tarot";

export const metadata: Metadata = {
  title: `${t("guide.cardsTitle")} — Oracul`,
  description: t("guide.cardsLead"),
  alternates: { canonical: cardsHub },
};

export default async function CardsHubPage() {
  const pages = await cardPages();
  const groups = [
    { title: t("guide.major"), items: pages.filter((page) => !page.card.suit) },
    ...SUITS.map((suit) => ({
      title: suitNames[suit].pt,
      items: pages.filter((page) => page.card.suit === suit),
    })),
  ];
  return (
    <GuidePage
      title={t("guide.cardsTitle")}
      lead={t("guide.cardsLead")}
      trail={[{ name: t("guide.cards"), path: cardsHub }]}
    >
      {groups.map((group) => (
        <GuideList
          key={group.title}
          title={group.title}
          items={group.items.map((page) => ({
            name: page.name,
            path: `${cardsHub}/${page.slug}`,
          }))}
        />
      ))}
      <GuideCta text={t("guide.cardCta")} button={t("guide.cardButton")} href="/tarot" />
    </GuidePage>
  );
}
