import type { Locale } from "@/i18n";
import type { SpreadId } from "@/lib/shared/tarot";
import { cardById } from "./deck";
import type { DrawnSlot } from "./draw";
import { spreadById, textOf } from "./spreads";

export function formatReading(input: {
  spreadId: SpreadId;
  question: string | null;
  cards: DrawnSlot[];
  locale: Locale;
}): { spreadName: string; question?: string; modeData: string } {
  const spread = spreadById(input.spreadId);
  if (!spread) throw new Error(`unknown spread ${input.spreadId}`);

  const lines = input.cards.map((slot) => {
    const card = cardById(slot.cardId);
    const position = spread.positions.find((item) => item.id === slot.position);
    if (!card || !position) throw new Error("reading card is not in the deck");
    const keywords = (slot.reversed ? card.keywords.reversed : card.keywords.upright)
      .map((keyword) => textOf(keyword, input.locale))
      .join(", ");
    const side = slot.reversed ? "reversed" : "upright";
    const positionName = textOf(position.name, input.locale);
    const cardName = textOf(card.names, input.locale);
    return `- Position "${positionName}": ${cardName} (${side}). Keywords: ${keywords}`;
  });

  const question = input.question?.replace(/["\r\n]+/g, " ").replace(/\s+/g, " ").trim();
  return {
    spreadName: textOf(spread.name, input.locale),
    question: question && question.length > 0 ? question : undefined,
    modeData: `CARDS:\n${lines.join("\n")}`,
  };
}
