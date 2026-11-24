import { TAROT_CARD_IDS, type TarotCardId } from "./ids";
import { spreadById } from "./spreads";
import type { SpreadId } from "@/lib/shared/tarot";

export type DrawnSlot = {
  cardId: TarotCardId;
  position: string;
  reversed: boolean;
};

/** Целое в диапазоне [0, maxExclusive). */
export type RandomInt = (maxExclusive: number) => number;

/** Фишер–Йейтс по колоде. Перевёрнутость решает вызывающий (в проде — 30%). */
export function drawSpread(
  spreadId: SpreadId,
  randomInt: RandomInt,
  reversed: () => boolean,
): DrawnSlot[] {
  const spread = spreadById(spreadId);
  if (!spread) throw new Error(`unknown spread ${spreadId}`);

  const deck = [...TAROT_CARD_IDS];
  for (let index = deck.length - 1; index > 0; index -= 1) {
    const swap = randomInt(index + 1);
    const current = deck[index];
    const other = deck[swap];
    if (current === undefined || other === undefined) {
      throw new Error("random index outside the deck");
    }
    deck[index] = other;
    deck[swap] = current;
  }

  return spread.positions.map((position, index) => {
    const cardId = deck[index];
    if (!cardId) throw new Error("deck shorter than the spread");
    return { cardId, position: position.id, reversed: reversed() };
  });
}
