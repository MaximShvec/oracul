import { z } from "zod";

export const natalSections = [
  "sun",
  "moon",
  "ascendant",
  "mercury",
  "venus",
  "mars",
  "jupiter_saturn",
  "outer_planets",
  "houses",
  "aspects",
  "summary",
] as const;

export type NatalSection = (typeof natalSections)[number];

export const natalSectionSchema = z.enum(natalSections);

const freeNatalSections = new Set<NatalSection>(["sun", "moon", "ascendant"]);

/** Полная карта — 15 velas: семь разделов по 2 и итог за 1. Солнце, Луна и ASC бесплатны. */
export function natalSectionCost(section: NatalSection): number {
  if (freeNatalSections.has(section)) return 0;
  if (section === "summary") return 1;
  return 2;
}

export type NatalBodyView = {
  id: string;
  longitude: number;
  sign: string;
  degree: number;
  retrograde: boolean;
  house: number | null;
  approximate: boolean;
};

export type NatalAspectView = {
  a: string;
  b: string;
  type: "conjunction" | "sextile" | "square" | "trine" | "opposition";
  orb: number;
  applying: boolean;
};

export type NatalChartView = {
  timeKnown: boolean;
  warning: "gap" | "ambiguous" | null;
  houseSystem: string | null;
  ascendant: number | null;
  mc: number | null;
  houses: number[];
  bodies: NatalBodyView[];
  aspects: NatalAspectView[];
  elements: Record<string, number>;
  dominantElement: string;
  dominantModality: string;
};

export type NatalPayload =
  | { status: "incomplete"; missing: ("date" | "place")[] }
  | { status: "ready"; chart: NatalChartView; place: string | null };
