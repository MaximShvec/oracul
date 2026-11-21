const ranges = [
  ["capricorn", 1, 19],
  ["aquarius", 2, 18],
  ["pisces", 3, 20],
  ["aries", 4, 19],
  ["taurus", 5, 20],
  ["gemini", 6, 20],
  ["cancer", 7, 22],
  ["leo", 8, 22],
  ["virgo", 9, 22],
  ["libra", 10, 22],
  ["scorpio", 11, 21],
  ["sagittarius", 12, 21],
] as const;

export const sunSigns = [
  "aries",
  "taurus",
  "gemini",
  "cancer",
  "leo",
  "virgo",
  "libra",
  "scorpio",
  "sagittarius",
  "capricorn",
  "aquarius",
  "pisces",
] as const;

export type SunSign = (typeof sunSigns)[number];

export function sunSign(isoDate: string | null | undefined): SunSign | null {
  if (!isoDate) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return null;
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  for (const [sign, endMonth, endDay] of ranges) {
    if (month < endMonth || (month === endMonth && day <= endDay)) {
      return sign;
    }
  }
  return "capricorn";
}
