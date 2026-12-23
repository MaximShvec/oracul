import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";
import { DECK, type TarotCard } from "@/lib/tarot";
import {
  parseCardArticles,
  parseDreamArticles,
  slugify,
  type CardArticle,
  type DreamArticle,
} from "./parse";
import { cardsHub, dreamsHub } from "./site";

export type CardPage = {
  slug: string;
  card: TarotCard;
  name: string;
  article: CardArticle;
};

const cardFiles = ["maiores", "copas", "ouros", "espadas", "paus"];

function read(...file: string[]): Promise<string> {
  return readFile(path.join(process.cwd(), "content", "seo", ...file), "utf8");
}

/** Читается на сборке: страницы и sitemap статические, в рантайме файлов контента нет. */
export const cardPages = cache(async (): Promise<CardPage[]> => {
  const sources = await Promise.all(cardFiles.map((name) => read("tarot", `${name}.md`)));
  const articles = parseCardArticles(sources.join("\n"));
  return DECK.map((card) => {
    const article = articles.get(card.id);
    if (!article) throw new Error(`no article for ${card.id}`);
    return { slug: slugify(card.names.pt), card, name: card.names.pt, article };
  });
});

export const dreamPages = cache(async (): Promise<DreamArticle[]> =>
  parseDreamArticles(await read("sonhos.md")),
);

export async function contentPaths(): Promise<string[]> {
  const [cards, dreams] = await Promise.all([cardPages(), dreamPages()]);
  return [
    cardsHub,
    ...cards.map((page) => `${cardsHub}/${page.slug}`),
    dreamsHub,
    ...dreams.map((page) => `${dreamsHub}/${page.slug}`),
  ];
}
