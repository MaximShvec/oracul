import { describe, expect, it } from "vitest";
import { formatPastDreams, isClarifyingQuestion, normalizeSymbol } from "./dreams";

describe("сны", () => {
  it("считает короткий вопрос уточнением", () => {
    expect(isClarifyingQuestion("Como você se sentiu nessa água?")).toBe(true);
    expect(
      isClarifyingQuestion(
        "A água voltou, e desta vez ela pede que você olhe para o que está evitando há semanas no trabalho e em casa.",
      ),
    ).toBe(false);
  });

  it("нормализует символ", () => {
    expect(normalizeSymbol("Ex-Partner")).toBe("ex_partner");
    expect(normalizeSymbol("água")).toBe("agua");
  });

  it("помечает воду как повтор", () => {
    const text = formatPastDreams([
      { dreamedOn: "2026-11-24", symbols: ["water", "house"], mood: "anxiety" },
      { dreamedOn: "2026-11-20", symbols: ["water"], mood: "fear" },
    ]);
    expect(text).toContain("symbols [water, house]");
    expect(text).toContain("RECURRING: water");
  });
});
