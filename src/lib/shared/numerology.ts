// Пифагорейская нумерология. Чистый TypeScript: без React и Next.js.

const MASTER = new Set([11, 22, 33]);

// A=1 … I=9, J=1 … R=9, S=1 … Z=8.
const LETTER_VALUES: Record<string, number> = {};
"abcdefghijklmnopqrstuvwxyz".split("").forEach((letter, index) => {
  LETTER_VALUES[letter] = (index % 9) + 1;
});

const FOLDED: Record<string, string> = {
  ß: "ss",
  ø: "o",
  æ: "ae",
  œ: "oe",
  đ: "d",
  ł: "l",
};

function digitSum(value: number): number {
  return String(Math.abs(value))
    .split("")
    .reduce((sum, digit) => sum + Number(digit), 0);
}

/** Сводит число к одной цифре. Мастер-числа 11, 22, 33 останавливают сведение, если `keepMaster`. */
export function reduceNumber(value: number, keepMaster = true): number {
  let current = Math.abs(Math.trunc(value));
  while (current > 9 && !(keepMaster && MASTER.has(current))) current = digitSum(current);
  return current;
}

/** Убирает диакритику (ã→a, ç→c, ñ→n) и всё, что не латинская буква. */
export function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .split("")
    .map((char) => FOLDED[char] ?? char)
    .join("")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z]/g, "");
}

export type NumerologyNumber = {
  /** Итоговое число: 1–9 или мастер-число 11, 22, 33. */
  value: number;
  /** Сумма до последнего сведения, например 23 для 23/5. Совпадает с `value`, если сводить нечего. */
  sum: number;
};

function parseIsoDate(
  isoDate: string,
): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { year, month, day };
}

/**
 * Число судьбы. День, месяц и год сводятся по отдельности (мастер-числа сохраняются),
 * затем складываются и сводятся ещё раз.
 */
export function lifePathNumber(birthDate: string): NumerologyNumber | null {
  const parts = parseIsoDate(birthDate);
  if (!parts) return null;
  const sum =
    reduceNumber(parts.month) + reduceNumber(parts.day) + reduceNumber(parts.year);
  return { value: reduceNumber(sum), sum };
}

/** Число выражения: сумма значений всех букв имени. Пустое имя или без латиницы — null. */
export function expressionNumber(name: string): NumerologyNumber | null {
  const letters = normalizeName(name);
  if (letters.length === 0) return null;
  const sum = letters
    .split("")
    .reduce((total, char) => total + (LETTER_VALUES[char] ?? 0), 0);
  return { value: reduceNumber(sum), sum };
}

/**
 * Личный год: день и месяц рождения плюс календарный год, сведённые до одной цифры (1–9).
 * Мастер-числа здесь не сохраняются.
 */
export function personalYearNumber(
  birthDate: string,
  year: number,
): NumerologyNumber | null {
  const parts = parseIsoDate(birthDate);
  if (!parts || !Number.isInteger(year) || year < 1) return null;
  const sum =
    reduceNumber(parts.day, false) +
    reduceNumber(parts.month, false) +
    reduceNumber(year, false);
  return { value: reduceNumber(sum, false), sum };
}

export type NumerologyProfile = {
  lifePath: NumerologyNumber | null;
  expression: NumerologyNumber | null;
  personalYear: NumerologyNumber | null;
  year: number;
};

export function numerologyProfile(input: {
  birthDate: string | null | undefined;
  name: string | null | undefined;
  year: number;
}): NumerologyProfile {
  const birthDate = input.birthDate ?? null;
  return {
    lifePath: birthDate ? lifePathNumber(birthDate) : null,
    expression: input.name ? expressionNumber(input.name) : null,
    personalYear: birthDate ? personalYearNumber(birthDate, input.year) : null,
    year: input.year,
  };
}

function describe(label: string, number: NumerologyNumber): string {
  const via = number.sum === number.value ? "" : ` (from ${number.sum})`;
  const master = MASTER.has(number.value) ? ", a master number" : "";
  return `${label}: ${number.value}${via}${master}`;
}

/** Блок MODE DATA для режима numerology. Числа посчитаны здесь, модель их не пересчитывает. */
export function formatNumerology(profile: NumerologyProfile): string {
  const lines = ["NUMEROLOGY NUMBERS (Pythagorean, already computed):"];
  lines.push(
    profile.lifePath
      ? describe("Life Path", profile.lifePath)
      : "Life Path: unknown (birth date missing)",
  );
  lines.push(
    profile.expression
      ? describe("Expression (from the name the user gave the app)", profile.expression)
      : "Expression: unknown (no usable name)",
  );
  lines.push(
    profile.personalYear
      ? describe(`Personal Year ${profile.year}`, profile.personalYear)
      : `Personal Year ${profile.year}: unknown (birth date missing)`,
  );

  const missing: string[] = [];
  if (!profile.lifePath)
    missing.push("the birth date (needed for Life Path and Personal Year)");
  if (!profile.expression) missing.push("a name");
  if (missing.length > 0) {
    lines.push(
      `Skip every unknown number. Gently ask for ${missing.join(" and ")} in the profile or onboarding. Never invent a number.`,
    );
  }
  return lines.join("\n");
}
