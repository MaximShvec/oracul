import { describe, expect, it } from "vitest";
import {
  canonicalSymbol,
  canonicalSymbols,
  formatPastDreams,
  isClarifyingQuestion,
  normalizeSymbol,
} from "./dreams";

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

  it("сводит близкие образы к одному символу", () => {
    expect(canonicalSymbol("rising_water")).toBe("water");
    expect(canonicalSymbol("dark_sea")).toBe("water");
    expect(canonicalSymbol("Água")).toBe("agua");
    expect(canonicalSymbol("ex_partner")).toBe("ex_partner");
    expect(canonicalSymbol("living_room")).toBe("room");
    expect(canonicalSymbols(["water", "rising_water", "house"])).toEqual(["water", "house"]);
  });

  it("находит повтор воды в снах из разных слов", () => {
    const text = formatPastDreams([
      { dreamedOn: "2026-11-26", symbols: ["water", "house", "books"], mood: "mixed" },
      { dreamedOn: "2026-11-25", symbols: ["dark_sea", "rising_water"], mood: "mixed" },
    ]);
    expect(text).toContain("RECURRING: water");
  });
});
