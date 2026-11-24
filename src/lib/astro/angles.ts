export const SIGNS = [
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

export type SignName = (typeof SIGNS)[number];

const ELEMENTS = ["fire", "earth", "air", "water"] as const;
const MODALITIES = ["cardinal", "fixed", "mutable"] as const;

export type ElementName = (typeof ELEMENTS)[number];
export type ModalityName = (typeof MODALITIES)[number];

export function norm(degrees: number): number {
  const value = degrees % 360;
  return value < 0 ? value + 360 : value;
}

/** Кратчайшая дуга от `from` к `to`, в диапазоне (-180, 180]. */
export function signedDelta(from: number, to: number): number {
  return norm(to - from + 180) - 180;
}

export function signOf(longitude: number): SignName {
  return SIGNS[Math.floor(norm(longitude) / 30)] ?? "aries";
}

export function signElement(sign: SignName): ElementName {
  return ELEMENTS[SIGNS.indexOf(sign) % 4] ?? "fire";
}

export function signModality(sign: SignName): ModalityName {
  return MODALITIES[SIGNS.indexOf(sign) % 3] ?? "cardinal";
}

export function degreeInSign(longitude: number): number {
  return norm(longitude) % 30;
}
