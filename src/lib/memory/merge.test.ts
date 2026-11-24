import { describe, expect, it } from "vitest";
import { MEMORY_LIMIT, mergeFacts, type MemoryFact } from "./merge";

const fact = (key: string, priority: number, updatedAt: number): MemoryFact => ({
  key,
  value: key,
  priority,
  updatedAt,
});

describe("mergeFacts", () => {
  it("обновляет факт с тем же key", () => {
    const merged = mergeFacts(
      [fact("partner", 1, 1)],
      [{ ...fact("partner", 2, 2), value: "Pedro" }],
    );
    expect(merged).toEqual([
      { key: "partner", value: "Pedro", priority: 2, updatedAt: 2 },
    ]);
  });

  it("при переполнении удаляет старые факты с низким priority", () => {
    const existing = Array.from({ length: MEMORY_LIMIT }, (_, index) =>
      fact(`k${index}`, index < 5 ? 1 : 3, index),
    );
    const merged = mergeFacts(existing, [fact("fresh", 2, 1000)]);
    expect(merged).toHaveLength(MEMORY_LIMIT);
    expect(merged.some((item) => item.key === "fresh")).toBe(true);
    expect(merged.some((item) => item.key === "k0")).toBe(false);
  });
});
