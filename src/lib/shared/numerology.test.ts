import { describe, expect, it } from "vitest";
import {
  expressionNumber,
  formatNumerology,
  lifePathNumber,
  normalizeName,
  numerologyProfile,
  personalYearNumber,
  reduceNumber,
} from "./numerology";

describe("reduceNumber", () => {
  it("сводит до одной цифры", () => {
    expect(reduceNumber(10)).toBe(1);
    expect(reduceNumber(19)).toBe(1);
    expect(reduceNumber(23)).toBe(5);
    expect(reduceNumber(0)).toBe(0);
  });

  it("останавливается на 11, 22, 33", () => {
    expect(reduceNumber(11)).toBe(11);
    expect(reduceNumber(22)).toBe(22);
    expect(reduceNumber(33)).toBe(33);
    expect(reduceNumber(29)).toBe(11);
    expect(reduceNumber(38)).toBe(11);
    expect(reduceNumber(44)).toBe(8);
  });

  it("сводит мастер-числа, если сохранять их не нужно", () => {
    expect(reduceNumber(11, false)).toBe(2);
    expect(reduceNumber(22, false)).toBe(4);
    expect(reduceNumber(29, false)).toBe(2);
  });
});

describe("lifePathNumber", () => {
  it("считает компоненты по отдельности", () => {
    // 11 + 11 + 1 = 23 → 5
    expect(lifePathNumber("1990-11-29")).toEqual({ value: 5, sum: 23 });
    // 6 + 3 + 5 = 14 → 5
    expect(lifePathNumber("1985-06-12")).toEqual({ value: 5, sum: 14 });
  });

  it("возвращает мастер-число, если сумма равна 11, 22 или 33", () => {
    // 4 + 5 + 2 = 11
    expect(lifePathNumber("2000-04-05")).toEqual({ value: 11, sum: 11 });
    // 11 + 9 + 2 = 22  (2000 → 2)
    expect(lifePathNumber("2000-11-09")).toEqual({ value: 22, sum: 22 });
  });

  it("не принимает неверную дату", () => {
    expect(lifePathNumber("1990-13-01")).toBeNull();
    expect(lifePathNumber("29/11/1990")).toBeNull();
    expect(lifePathNumber("")).toBeNull();
  });
});

describe("normalizeName и expressionNumber", () => {
  it("убирает диакритику и лишние знаки", () => {
    expect(normalizeName("João")).toBe("joao");
    expect(normalizeName("Conceição")).toBe("conceicao");
    expect(normalizeName("  Núñez-Åsa 2 ")).toBe("nunezasa");
  });

  it("не отличает ã от a и ç от c", () => {
    expect(expressionNumber("João")).toEqual(expressionNumber("Joao"));
    expect(expressionNumber("Conceição")).toEqual(expressionNumber("Conceicao"));
  });

  it("использует пифагорейскую таблицу", () => {
    // A=1 N=5 A=1
    expect(expressionNumber("Ana")).toEqual({ value: 7, sum: 7 });
    // JOAO 1+6+1+6=14, SILVA 1+9+3+4+1=18, всего 32 → 5
    expect(expressionNumber("João Silva")).toEqual({ value: 5, sum: 32 });
    // Z=8, S=1, R=9: проверяем края строк таблицы
    expect(expressionNumber("Z")).toEqual({ value: 8, sum: 8 });
    expect(expressionNumber("S")).toEqual({ value: 1, sum: 1 });
    expect(expressionNumber("R")).toEqual({ value: 9, sum: 9 });
  });

  it("сохраняет мастер-число", () => {
    // E=5 V=4 A=1 L=3 I=9: 22
    expect(expressionNumber("Eva Li")).toEqual({ value: 22, sum: 22 });
  });

  it("пустое имя или без латиницы дают null", () => {
    expect(expressionNumber("")).toBeNull();
    expect(expressionNumber("  123 ")).toBeNull();
    expect(expressionNumber("Анна")).toBeNull();
  });
});

describe("personalYearNumber", () => {
  it("сводит день, месяц и год до одной цифры", () => {
    // 15 → 6, май → 5, 2026 → 1: 12 → 3
    expect(personalYearNumber("1990-05-15", 2026)).toEqual({ value: 3, sum: 12 });
    // 29 → 2, 11 → 2, 2026 → 1: 5
    expect(personalYearNumber("1990-11-29", 2026)).toEqual({ value: 5, sum: 5 });
  });

  it("меняется с годом и не даёт мастер-чисел", () => {
    const years = [2025, 2026, 2027].map((year) =>
      personalYearNumber("1990-05-15", year),
    );
    expect(years.map((entry) => entry?.value)).toEqual([2, 3, 4]);
    for (let year = 2000; year < 2060; year += 1) {
      const value = personalYearNumber("1984-11-22", year)?.value ?? 0;
      expect(value).toBeGreaterThanOrEqual(1);
      expect(value).toBeLessThanOrEqual(9);
    }
  });

  it("не принимает неверные данные", () => {
    expect(personalYearNumber("bad", 2026)).toBeNull();
    expect(personalYearNumber("1990-05-15", 0)).toBeNull();
  });
});

describe("formatNumerology", () => {
  it("описывает все три числа и мастер-число", () => {
    const text = formatNumerology(
      numerologyProfile({ birthDate: "2000-04-05", name: "Eva Li", year: 2026 }),
    );
    expect(text).toContain("Life Path: 11, a master number");
    expect(text).toContain("Expression (from the name the user gave the app): 22");
    expect(text).toContain("Personal Year 2026:");
    expect(text).not.toContain("Never invent");
  });

  it("показывает сумму, из которой получилось число", () => {
    const text = formatNumerology(
      numerologyProfile({ birthDate: "1990-11-29", name: "Ana", year: 2026 }),
    );
    expect(text).toContain("Life Path: 5 (from 23)");
  });

  it("не придумывает неизвестные числа", () => {
    const text = formatNumerology(
      numerologyProfile({ birthDate: null, name: null, year: 2026 }),
    );
    expect(text).toContain("Life Path: unknown");
    expect(text).toContain("Expression: unknown");
    expect(text).toContain("Personal Year 2026: unknown");
    expect(text).toContain("Never invent a number");
  });
});
