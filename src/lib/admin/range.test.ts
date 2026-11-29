import { describe, expect, it } from "vitest";
import { daysIn, parseRange, rangeBounds } from "./range";

const now = new Date("2026-11-29T12:00:00.000Z");

describe("parseRange", () => {
  it("по умолчанию — последние 14 дней", () => {
    const range = parseRange(null, null, now);
    expect(range).toEqual({ from: "2026-11-16", to: "2026-11-29" });
    expect(daysIn(range)).toHaveLength(14);
  });

  it("не пускает будущее и мусор", () => {
    expect(parseRange("abc", "2027-01-01", now).to).toBe("2026-11-29");
    expect(parseRange("2026-02-31", null, now).from).toBe("2026-11-16");
  });

  it("перевёрнутый диапазон сжимает до одного дня, длинный режет до 90 дней", () => {
    expect(parseRange("2026-11-29", "2026-11-20", now)).toEqual({
      from: "2026-11-20",
      to: "2026-11-20",
    });
    const wide = parseRange("2020-01-01", "2026-11-29", now);
    expect(daysIn(wide)).toHaveLength(90);
  });

  it("границы включают последний день целиком", () => {
    const { start, end } = rangeBounds({ from: "2026-11-28", to: "2026-11-29" });
    expect(start.toISOString()).toBe("2026-11-28T00:00:00.000Z");
    expect(end.toISOString()).toBe("2026-11-30T00:00:00.000Z");
  });
});
