import { describe, expect, it } from "vitest";
import { googleBlockedIn, nextActiveDays, offerPaused } from "./offer";

const day = 24 * 60 * 60 * 1000;
const now = 1_000 * day;

describe("offerPaused", () => {
  it("stays quiet for three days after a refusal", () => {
    expect(offerPaused(null, now)).toBe(false);
    expect(offerPaused(now - 3 * day + 1, now)).toBe(true);
    expect(offerPaused(now - 3 * day, now)).toBe(false);
  });
});

describe("nextActiveDays", () => {
  it("counts different days, not visits", () => {
    const first = nextActiveDays(null, "2026-12-01");
    expect(nextActiveDays(first, "2026-12-01").count).toBe(1);
    const second = nextActiveDays(first, "2026-12-04");
    expect(nextActiveDays(second, "2026-12-05")).toEqual({
      last: "2026-12-05",
      count: 3,
    });
  });
});

describe("googleBlockedIn", () => {
  it("knows in-app browsers from normal ones", () => {
    expect(googleBlockedIn("Mozilla/5.0 (iPhone) Mobile/15E148 Instagram 300.0")).toBe(
      true,
    );
    expect(
      googleBlockedIn("Mozilla/5.0 (Linux; Android 14; SM-A15; wv) Chrome/130"),
    ).toBe(true);
    expect(
      googleBlockedIn(
        "Mozilla/5.0 (Linux; Android 14; K) Chrome/130 Mobile Safari/537.36",
      ),
    ).toBe(false);
  });
});
