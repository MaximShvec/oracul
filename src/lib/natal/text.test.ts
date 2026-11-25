import { describe, expect, it } from "vitest";
import { computeNatalChart } from "@/lib/astro";
import { natalSectionCost } from "@/lib/shared/natal";
import { formatNatalData, separateLongitudes } from "./text";

describe("текст карты", () => {
  const chart = computeNatalChart({
    date: "1990-01-15",
    time: "23:40",
    tz: "America/Sao_Paulo",
    lat: -23.55,
    lon: -46.63,
  });

  it("в итоге называет Солнце и не больше трёх аспектов", () => {
    const text = formatNatalData(chart, "summary");
    expect(text).toContain("sun:");
    expect(text).toContain("moon:");
    expect(text).toContain("ascendant:");
    const aspects = text.split("\n").filter((line) => line.includes("orb"));
    expect(aspects.length).toBeLessThanOrEqual(3);
  });

  it("без времени не выдумывает асцендент", () => {
    const open = computeNatalChart({
      date: "1990-01-15",
      tz: "America/Sao_Paulo",
      lat: -23.55,
      lon: -46.63,
    });
    expect(formatNatalData(open, "summary")).toContain("Ascendant: unknown");
  });
});

describe("стоимость разделов", () => {
  it("оставляет большую тройку бесплатной и собирает полную карту в 15", () => {
    expect(natalSectionCost("sun")).toBe(0);
    expect(natalSectionCost("moon")).toBe(0);
    expect(natalSectionCost("ascendant")).toBe(0);
    const total = [
      "mercury",
      "venus",
      "mars",
      "jupiter_saturn",
      "outer_planets",
      "houses",
      "aspects",
      "summary",
    ]
      .map((section) => natalSectionCost(section as "summary"))
      .reduce((sum, cost) => sum + cost, 0);
    expect(total).toBe(15);
  });
});

describe("подписи на колесе", () => {
  it("разводит две близкие долготы", () => {
    const placed = separateLongitudes([
      { id: "sun", longitude: 10 },
      { id: "moon", longitude: 12 },
    ]);
    const sun = placed.find((point) => point.id === "sun")?.longitude ?? 0;
    const moon = placed.find((point) => point.id === "moon")?.longitude ?? 0;
    const gap = Math.min(Math.abs(moon - sun), 360 - Math.abs(moon - sun));
    expect(gap).toBeGreaterThanOrEqual(7.9);
  });
});
