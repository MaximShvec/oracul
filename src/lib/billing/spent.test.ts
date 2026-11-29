import { describe, expect, it, vi } from "vitest";

const rows: { total: string }[][] = [];

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({
  getDb: () => ({
    select: () => ({
      from: () => ({ where: () => Promise.resolve(rows.shift() ?? [{ total: "0" }]) }),
    }),
  }),
}));

describe("spentTodayUsd", () => {
  it("складывает чат и остальные вызовы LLM", async () => {
    rows.push([{ total: "1.25" }], [{ total: "0.5" }]);
    const { spentTodayUsd, invalidateSpentToday } = await import("./spent");
    invalidateSpentToday();
    expect(await spentTodayUsd()).toBeCloseTo(1.75, 6);
  });

  it("берёт значение из кэша и пересчитывает после инвалидации", async () => {
    const { spentTodayUsd, invalidateSpentToday } = await import("./spent");
    invalidateSpentToday();
    rows.push([{ total: "2" }], [{ total: "0" }]);
    expect(await spentTodayUsd()).toBe(2);
    rows.push([{ total: "9" }], [{ total: "0" }]);
    expect(await spentTodayUsd()).toBe(2);
    invalidateSpentToday();
    expect(await spentTodayUsd()).toBe(9);
  });
});
