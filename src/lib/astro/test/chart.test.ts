import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { norm } from "../angles";
import { computeNatalChart } from "../chart";
import { computeSynastry, keyAspects } from "../synastry";
import { resolveLocalTime } from "../time";

type Fixture = {
  name: string;
  input: { date: string; time: string; tz: string; lat: number; lon: number };
  sun: number;
  moon: number;
  ascendant: number;
  mc: number;
  houses: number[];
};

const fixtures = JSON.parse(
  readFileSync(new URL("./fixtures/reference-charts.json", import.meta.url), "utf8"),
) as Fixture[];

function angularDistance(a: number, b: number): number {
  const raw = Math.abs(a - b) % 360;
  return Math.min(raw, 360 - raw);
}

describe("местное время", () => {
  it("берёт более ранний из двух одинаковых часов", () => {
    const resolved = resolveLocalTime({
      date: "2018-02-17",
      time: "23:30",
      timeZone: "America/Sao_Paulo",
    });
    expect(resolved.warning).toBe("ambiguous");
    expect(resolved.utc.toISOString()).toBe("2018-02-18T01:30:00.000Z");
  });

  it("несуществующий час считает по смещению до перевода стрелок", () => {
    const resolved = resolveLocalTime({
      date: "2017-10-15",
      time: "00:30",
      timeZone: "America/Sao_Paulo",
    });
    expect(resolved.warning).toBe("gap");
    expect(resolved.utc.toISOString()).toBe("2017-10-15T03:30:00.000Z");
  });
});

describe("натальная карта", () => {
  it("держит Солнце 1 января 2000 в Козероге", () => {
    const chart = computeNatalChart({
      date: "2000-01-01",
      time: "12:00",
      tz: "UTC",
      lat: 51.5,
      lon: -0.12,
    });
    const sun = chart.bodies.find((body) => body.id === "sun");
    expect(sun?.sign).toBe("capricorn");
    expect(sun && sun.longitude).toBeGreaterThan(279.5);
    expect(sun && sun.longitude).toBeLessThan(281.5);
    expect(angularDistance(chart.ascendant ?? 0, chart.houses[0] ?? 0)).toBeLessThan(
      0.02,
    );
    expect(
      angularDistance(norm((chart.ascendant ?? 0) + 180), chart.houses[6] ?? 0),
    ).toBeLessThan(0.02);
    expect(angularDistance(chart.mc ?? 0, chart.houses[9] ?? 0)).toBeLessThan(0.02);
  });

  it("без времени не строит дома и помечает Луну", () => {
    const chart = computeNatalChart({
      date: "1990-06-15",
      tz: "America/Sao_Paulo",
      lat: -23.55,
      lon: -46.63,
    });
    expect(chart.timeKnown).toBe(false);
    expect(chart.houses).toEqual([]);
    expect(chart.bodies.find((body) => body.id === "moon")?.approximate).toBe(true);
  });

  it("за полярным кругом переключается на Whole Sign", () => {
    const chart = computeNatalChart({
      date: "2001-03-21",
      time: "06:00",
      tz: "UTC",
      lat: 70,
      lon: 25,
    });
    expect(chart.houseSystem).toBe("whole_sign");
    expect(chart.houses[0]! % 30).toBeCloseTo(0, 5);
  });

  it("считает карту быстрее 50 мс", () => {
    const started = performance.now();
    computeNatalChart({
      date: "1988-11-02",
      time: "14:40",
      tz: "America/Sao_Paulo",
      lat: -23.55,
      lon: -46.63,
    });
    expect(performance.now() - started).toBeLessThan(50);
  });

  it("совпадает с эталонными долготами", () => {
    for (const fixture of fixtures) {
      const chart = computeNatalChart(fixture.input);
      const sun = chart.bodies.find((body) => body.id === "sun")?.longitude ?? -1;
      const moon = chart.bodies.find((body) => body.id === "moon")?.longitude ?? -1;
      expect(angularDistance(sun, fixture.sun), fixture.name).toBeLessThanOrEqual(0.1);
      expect(angularDistance(moon, fixture.moon), fixture.name).toBeLessThanOrEqual(0.1);
      expect(
        angularDistance(chart.ascendant ?? -1, fixture.ascendant),
        fixture.name,
      ).toBeLessThanOrEqual(0.5);
      expect(
        angularDistance(chart.mc ?? -1, fixture.mc),
        fixture.name,
      ).toBeLessThanOrEqual(0.5);
      fixture.houses.forEach((cusp, index) => {
        expect(
          angularDistance(chart.houses[index] ?? -1, cusp),
          `${fixture.name} ${index + 1}`,
        ).toBeLessThanOrEqual(1);
      });
    }
  });
});

describe("синастрия", () => {
  it("даёт один и тот же балл при повторе", () => {
    const a = computeNatalChart({
      date: "1992-04-03",
      time: "08:15",
      tz: "America/Sao_Paulo",
      lat: -23.55,
      lon: -46.63,
    });
    const b = computeNatalChart({
      date: "1990-11-20",
      time: "21:05",
      tz: "America/Sao_Paulo",
      lat: -22.9,
      lon: -43.2,
    });
    const first = computeSynastry(a, b);
    expect(first).toEqual(computeSynastry(a, b));
    expect(first.score).toBeGreaterThanOrEqual(0);
    expect(first.score).toBeLessThanOrEqual(100);
    const keys = keyAspects(first.aspects);
    expect(keys).toEqual(keyAspects(first.aspects));
    expect(keys.length).toBe(Math.min(3, first.aspects.length));
  });
});
