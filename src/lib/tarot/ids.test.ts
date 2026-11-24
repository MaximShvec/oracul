import { describe, expect, it } from "vitest";
import { TAROT_CARD_IDS } from "./ids";

describe("TAROT_CARD_IDS", () => {
  it("содержит 78 уникальных ID", () => {
    expect(TAROT_CARD_IDS).toHaveLength(78);
    expect(new Set(TAROT_CARD_IDS).size).toBe(78);
  });

  it("начинается со Шута и заканчивается королём пентаклей", () => {
    expect(TAROT_CARD_IDS[0]).toBe("major_00_fool");
    expect(TAROT_CARD_IDS[21]).toBe("major_21_world");
    expect(TAROT_CARD_IDS[22]).toBe("wands_01_ace");
    expect(TAROT_CARD_IDS[77]).toBe("pentacles_14_king");
  });
});
