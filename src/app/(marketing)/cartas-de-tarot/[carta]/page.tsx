import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  GuideCta,
  GuideList,
  GuidePage,
  GuideSection,
} from "@/components/guide/guide-page";
import { CardPlate } from "@/components/tarot/card-plate";
import { t } from "@/i18n";
import { cardPages } from "@/lib/seo/content";
import { metaDescription } from "@/lib/seo/parse";
import { cardsHub } from "@/lib/seo/site";
import { assetUrl } from "@/lib/shared";
import { tarotFacePath } from "@/lib/shared/tarot";

type Props = { params: Promise<{ carta: string }> };

const assetsBase = process.env.NEXT_PUBLIC_ASSETS_URL ?? "";

export const dynamicParams = false;

export async function generateStaticParams() {
  return (await cardPages()).map((page) => ({ carta: page.slug }));
}

async function find(props: Props) {
  const { carta } = await props.params;
  const pages = await cardPages();
  const page = pages.find((entry) => entry.slug === carta);
  if (!page) notFound();
  return { page, pages };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { page } = await find(props);
  return {
    title: `${page.name} ${t("guide.cardTitle")}: ${t("guide.cardMeta")}`,
    description: metaDescription(page.article.resumo),
    alternates: { canonical: `${cardsHub}/${page.slug}` },
  };
}

export default async function CardPage(props: Props) {
  const { page, pages } = await find(props);
  const { article, card, name } = page;
  const siblings = pages.filter((other) => other.card.suit === card.suit);
  const position = siblings.indexOf(page);
  const near = [-3, -2, -1, 1, 2, 3].map(
    (step) => siblings[(position + step + siblings.length) % siblings.length],
  );
  const sameNumber = pages.filter(
    (other) => card.suit && other.card.suit !== card.suit && other.card.suit,
  );
  const related = [
    ...near,
    ...sameNumber.filter((other) => other.card.number === card.number),
  ].flatMap((other) =>
    other ? [{ name: other.name, path: `${cardsHub}/${other.slug}` }] : [],
  );

  return (
    <GuidePage
      article
      title={`${name} ${t("guide.cardTitle")}`}
      trail={[
        { name: t("guide.cards"), path: cardsHub },
        { name, path: `${cardsHub}/${page.slug}` },
      ]}
    >
      <div className="mt-8 flex flex-col items-center gap-7 sm:flex-row sm:items-start">
        {assetsBase ? (
          <div className="relative w-44 shrink-0 overflow-hidden rounded-xl border border-gold/40 shadow-[0_24px_50px_-20px_rgba(0,0,0,0.9)] sm:w-52">
            {/* Карта с CDN, а не оптимизируемая картинка Next. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={assetUrl(assetsBase, tarotFacePath(card.id))}
              alt={`${name} ${t("guide.cardTitle")}`}
              width={600}
              height={1050}
              fetchPriority="high"
              className="h-auto w-full"
            />
            <CardPlate name={name} reversed={false} />
          </div>
        ) : null}
        <div>
          <p className="text-[1.1rem] leading-relaxed text-parchment/90">
            {article.resumo}
          </p>
          <p className="mt-4 text-sm leading-relaxed text-mist">
            <span className="text-gold">{t("guide.keywords")}: </span>
            {card.keywords.upright.map((keyword) => keyword.pt).join(", ")}
          </p>
        </div>
      </div>
      <GuideSection title={t("guide.love")}>{article.amor}</GuideSection>
      <GuideSection title={t("guide.feelings")}>{article.sentimentos}</GuideSection>
      <GuideSection title={`${name}: ${t("guide.yesNo").toLowerCase()}`}>
        <strong className="font-semibold text-candle capitalize">
          {article.verdict}.
        </strong>{" "}
        {article.verdictText}
      </GuideSection>
      <GuideSection title={t("guide.work")}>{article.trabalho}</GuideSection>
      <GuideSection title={`${name}: ${t("guide.reversed").toLowerCase()}`}>
        {article.invertida}
      </GuideSection>
      <GuideSection title={t("guide.advice")}>{article.conselho}</GuideSection>
      <GuideCta text={t("guide.cardCta")} button={t("guide.cardButton")} href="/tarot" />
      <GuideList
        title={t("guide.moreCards")}
        items={related}
        all={{ name: t("guide.allCards"), path: cardsHub }}
      />
    </GuidePage>
  );
}
