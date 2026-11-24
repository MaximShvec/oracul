import { describe, expect, it } from "vitest";
import { TAROT_CARD_IDS } from "./ids";
import { DECK } from "./deck";
import { drawSpread } from "./draw";
import { formatReading } from "./format";
import { SPREADS } from "./spreads";

function sequence(seed: number) {
  let state = seed >>> 0;
  return (max: number) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state % max;
  };
}

describe("колода", () => {
  it("покрывает 78 ID в том же порядке", () => {
    expect(DECK.map((card) => card.id)).toEqual([...TAROT_CARD_IDS]);
  });

  it("dá 4–6 palavras-chave em pt, es e en", () => {
    for (const card of DECK) {
      for (const side of [card.keywords.upright, card.keywords.reversed]) {
        expect(side.length, card.id).toBeGreaterThanOrEqual(4);
        expect(side.length, card.id).toBeLessThanOrEqual(6);
        for (const keyword of side) {
          expect(keyword.pt.length, card.id).toBeGreaterThan(0);
          expect(keyword.es.length, card.id).toBeGreaterThan(0);
          expect(keyword.en.length, card.id).toBeGreaterThan(0);
        }
      }
    }
  });
});

describe("drawSpread", () => {
  it("não repete cartas e respeita as posições", () => {
    for (const spread of SPREADS) {
      const drawn = drawSpread(spread.id, sequence(7), () => false);
      expect(drawn).toHaveLength(spread.positions.length);
      expect(new Set(drawn.map((card) => card.cardId)).size).toBe(drawn.length);
      expect(drawn.map((card) => card.position)).toEqual(
        spread.positions.map((position) => position.id),
      );
      expect(drawn.every((card) => card.reversed === false)).toBe(true);
    }
  });

  it("é determinístico para a mesma fonte", () => {
    const first = drawSpread("celtic_cross", sequence(3), () => false);
    const second = drawSpread("celtic_cross", sequence(3), () => false);
    expect(second).toEqual(first);
  });
});

describe("formatReading", () => {
  it("nomeia carta, posição e palavras em pt-BR", () => {
    const text = formatReading({
      spreadId: "three_cards",
      question: 'ele disse "volta"',
      cards: [
        { cardId: "major_00_fool", position: "past", reversed: false },
        { cardId: "cups_01_ace", position: "present", reversed: true },
        { cardId: "pentacles_14_king", position: "future", reversed: false },
      ],
      locale: "pt-BR",
    });
    expect(text.spreadName).toBe("Três cartas");
    expect(text.question).toBe("ele disse volta");
    expect(text.modeData).toContain('Position "O passado": O Louco (upright)');
    expect(text.modeData).toContain("Ás de Copas (reversed)");
    expect(text.modeData).toContain("Rei de Ouros (upright)");
    expect(text.modeData).toContain("começos");
  });
});
