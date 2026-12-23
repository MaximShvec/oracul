import { expect, it } from "vitest";
import { nextMidnight } from "./day";

it("считает полночь по поясу пользователя", () => {
  const now = new Date("2026-12-23T02:30:00Z");
  expect(nextMidnight(now, "America/Sao_Paulo").toISOString()).toBe(
    "2026-12-23T03:00:00.000Z",
  );
  expect(nextMidnight(now, "America/Manaus").toISOString()).toBe(
    "2026-12-23T04:00:00.000Z",
  );
});

it("неизвестный пояс считает бразильским", () => {
  const now = new Date("2026-12-23T12:00:00Z");
  for (const zone of [null, undefined, "", "Mars/Olympus"]) {
    expect(nextMidnight(now, zone).toISOString()).toBe("2026-12-24T03:00:00.000Z");
  }
});
