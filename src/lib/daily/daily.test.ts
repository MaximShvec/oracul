import { describe, expect, it } from "vitest";
import { computeTransits } from "@/lib/astro";
import { computeNatalChart } from "@/lib/astro";
import { isoDateSchema, localDate } from "@/lib/shared/daily";
import { validBearer } from "./cron";
import { formatSkyForSign, formatTransitsToNatal } from "./text";

describe("validBearer", () => {
  it("принимает только точный секрет", () => {
    expect(validBearer("Bearer s3cret", "s3cret")).toBe(true);
    expect(validBearer("Bearer s3cret!", "s3cret")).toBe(false);
    expect(validBearer("s3cret", "s3cret")).toBe(false);
    expect(validBearer("Basic s3cret", "s3cret")).toBe(false);
  });

  it("закрыт, если секрет не задан или заголовка нет", () => {
    expect(validBearer("Bearer ", "s3cret")).toBe(false);
    expect(validBearer(null, "s3cret")).toBe(false);
    expect(validBearer("Bearer x", undefined)).toBe(false);
    expect(validBearer("Bearer ", undefined)).toBe(false);
  });
});

describe("localDate", () => {
  const instant = new Date("2026-11-26T02:30:00.000Z");

  it("считает календарный день в часовом поясе пользователя", () => {
    expect(localDate(instant, "America/Sao_Paulo")).toBe("2026-11-25");
    expect(localDate(instant, "Europe/Minsk")).toBe("2026-11-26");
  });

  it("для неизвестного пояса берёт Сан-Паулу", () => {
    expect(localDate(instant, "Nope/Zone")).toBe("2026-11-25");
    expect(localDate(instant, null)).toBe("2026-11-25");
  });

  it("проверяет формат даты", () => {
    expect(isoDateSchema.safeParse("2026-11-25").success).toBe(true);
    expect(isoDateSchema.safeParse("25/11/2026").success).toBe(false);
  });
});

describe("тексты для промптов", () => {
  const moment = new Date("2026-11-26T15:00:00.000Z");
  const natal = computeNatalChart({
    date: "1990-05-15",
    time: "14:30",
    tz: "America/Sao_Paulo",
    lat: -23.55,
    lon: -46.63,
  });

  it("небо знака содержит дату, дома от знака и все тела", () => {
    const text = formatSkyForSign(computeTransits(moment), "leo");
    expect(text).toContain("Sky on 2026-11-26");
    expect(text).toContain("sun:");
    expect(text).toContain("from leo");
    expect(text.split("\n").filter((line) => line.startsWith("pluto:"))).toHaveLength(1);
  });

  it("транзиты к карте идут от узких орбов и не длиннее шести", () => {
    const text = formatTransitsToNatal(computeTransits(moment, natal));
    const lines = text.split("\n").filter((line) => line.startsWith("transit "));
    expect(lines.length).toBeLessThanOrEqual(6);
    const orbs = lines.map((line) => Number(/orb ([\d.]+)°/.exec(line)?.[1]));
    expect([...orbs].sort((a, b) => a - b)).toEqual(orbs);
    for (const line of lines) expect(line).toMatch(/^transit \w+ \w+ natal \w+/);
  });

  it("без аспектов к карте просит говорить о Луне", () => {
    const empty = { ...computeTransits(moment), toNatal: [] };
    expect(formatTransitsToNatal(empty)).toContain("Moon sign");
  });
});
