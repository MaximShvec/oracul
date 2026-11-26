import { crossAspects, type FoundAspect, type Point } from "./aspects";
import type { NatalChart } from "./chart";
import { eclipticLongitude, PLANETS, astroTime, trueNorthNode } from "./positions";

const HARMONY: Record<FoundAspect["type"], number> = {
  conjunction: 12,
  trine: 8,
  sextile: 5,
  square: -8,
  opposition: -6,
};

const LUMINARIES = new Set(["sun", "moon", "ascendant"]);

function pointsOf(chart: NatalChart): Point[] {
  return chart.bodies
    .filter((body) => body.id !== "north_node")
    .map((body) => ({ id: body.id, longitude: body.longitude }));
}

/**
 * Балл 0–100. База 50. Каждый межкартовый аспект двигает балл на
 * вес аспекта (соединение +12, трин +8, секстиль +5, квадрат −8, оппозиция −6),
 * умноженный на (1 − орб / максимальный орб) и на 1.4, если участвует Солнце, Луна или ASC.
 * Результат ограничивается 0…100 и округляется.
 */
export function aspectContribution(aspect: FoundAspect): number {
  const max = aspect.type === "sextile" ? 4 : 8;
  const tightness = Math.max(0, 1 - aspect.orb / max);
  const personal =
    LUMINARIES.has(aspect.a.replace(/^[ab]:/, "")) ||
    LUMINARIES.has(aspect.b.replace(/^[ab]:/, ""))
      ? 1.4
      : 1;
  return HARMONY[aspect.type] * tightness * personal;
}

/** Три аспекта с самым большим вкладом в балл. Порядок стабилен при равном весе. */
export function keyAspects(aspects: FoundAspect[], count = 3): FoundAspect[] {
  return [...aspects]
    .sort((left, right) => {
      const weight =
        Math.abs(aspectContribution(right)) - Math.abs(aspectContribution(left));
      if (Math.abs(weight) > 1e-9) return weight;
      if (left.orb !== right.orb) return left.orb - right.orb;
      const leftKey = `${left.a}|${left.type}|${left.b}`;
      const rightKey = `${right.a}|${right.type}|${right.b}`;
      if (leftKey < rightKey) return -1;
      if (leftKey > rightKey) return 1;
      return 0;
    })
    .slice(0, count);
}

export function compatibilityScore(aspects: FoundAspect[]): number {
  const raw = aspects.reduce((sum, aspect) => sum + aspectContribution(aspect), 0);
  return Math.max(0, Math.min(100, Math.round(50 + raw)));
}

function anHourLater(chart: NatalChart): Map<string, number> {
  const time = astroTime(new Date(new Date(chart.utc).getTime() + 3_600_000));
  const map = new Map<string, number>();
  for (const planet of PLANETS) map.set(planet, eclipticLongitude(planet, time));
  if (chart.ascendant !== null) map.set("ascendant", chart.ascendant);
  if (chart.mc !== null) map.set("midheaven", chart.mc);
  return map;
}

export function computeSynastry(
  a: NatalChart,
  b: NatalChart,
): {
  aspects: FoundAspect[];
  score: number;
} {
  const aspects = crossAspects(pointsOf(a), pointsOf(b), anHourLater(a), anHourLater(b));
  return { aspects, score: compatibilityScore(aspects) };
}

export function skyLongitudes(date: Date): Map<string, number> {
  const time = astroTime(date);
  const map = new Map<string, number>();
  for (const planet of PLANETS) map.set(planet, eclipticLongitude(planet, time));
  map.set("north_node", trueNorthNode(time));
  return map;
}
