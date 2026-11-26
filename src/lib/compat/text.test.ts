import { describe, expect, it } from "vitest";
import { computeNatalChart, computeSynastry } from "@/lib/astro";
import { chartForBirth } from "./birth";
import { formatSynastry } from "./text";

const user = computeNatalChart({
  date: "1992-04-03",
  time: "08:15",
  tz: "America/Sao_Paulo",
  lat: -23.55,
  lon: -46.63,
});

const partner = computeNatalChart({
  date: "1990-11-20",
  time: "21:05",
  tz: "America/Sao_Paulo",
  lat: -22.9,
  lon: -43.2,
});

describe("текст синастрии", () => {
  it("называет тот же балл и те же три аспекта, что показывает экран", () => {
    const formatted = formatSynastry({
      userName: "Ana",
      partnerName: "Pedro",
      user,
      partner,
      partnerTimeWithoutPlace: false,
    });
    const score = computeSynastry(user, partner).score;
    expect(formatted.view.score).toBe(score);
    expect(formatted.text).toContain(`Score ${score}/100`);
    expect(formatted.view.aspects.length).toBeGreaterThan(0);
    for (const aspect of formatted.view.aspects) {
      expect(formatted.text).toContain(
        `user ${aspect.userBody} ${aspect.type} partner ${aspect.partnerBody}`,
      );
    }
  });
});

describe("карта без города", () => {
  it("не строит асцендент, если час есть, а места нет", () => {
    const built = chartForBirth({
      date: "1992-02-05",
      time: "02:15",
      lat: null,
      lon: null,
      tz: null,
      fallbackTz: "America/Sao_Paulo",
    });
    expect(built.timeIgnored).toBe(true);
    expect(built.chart.ascendant).toBeNull();
    expect(built.chart.bodies.some((body) => body.id === "sun")).toBe(true);
  });
});
