import { norm, signedDelta } from "./angles";

export const ASPECTS = [
  { name: "conjunction", angle: 0 },
  { name: "sextile", angle: 60 },
  { name: "square", angle: 90 },
  { name: "trine", angle: 120 },
  { name: "opposition", angle: 180 },
] as const;

export type AspectName = (typeof ASPECTS)[number]["name"];

export type Point = { id: string; longitude: number };

export type FoundAspect = {
  a: string;
  b: string;
  type: AspectName;
  orb: number;
  applying: boolean;
};

const LUMINARIES = new Set(["sun", "moon"]);

function maxOrb(type: AspectName, a: string, b: string): number {
  if (type === "sextile") return 4;
  if (LUMINARIES.has(a) || LUMINARIES.has(b)) return 8;
  return 6;
}

function separation(a: number, b: number, angle: number): number {
  return Math.abs(Math.abs(signedDelta(a, b)) - angle);
}

export function findAspects(points: Point[], later: Map<string, number>): FoundAspect[] {
  const found: FoundAspect[] = [];
  for (let i = 0; i < points.length; i += 1) {
    for (let j = i + 1; j < points.length; j += 1) {
      const left = points[i];
      const right = points[j];
      if (!left || !right) continue;
      let best: { type: AspectName; orb: number; angle: number } | null = null;
      for (const aspect of ASPECTS) {
        const orb = separation(left.longitude, right.longitude, aspect.angle);
        const limit = maxOrb(aspect.name, left.id, right.id);
        if (orb > limit) continue;
        if (!best || orb < best.orb)
          best = { type: aspect.name, orb, angle: aspect.angle };
      }
      if (!best) continue;
      const leftLater = later.get(left.id);
      const rightLater = later.get(right.id);
      const future =
        leftLater !== undefined && rightLater !== undefined
          ? separation(leftLater, rightLater, best.angle)
          : best.orb;
      found.push({
        a: left.id,
        b: right.id,
        type: best.type,
        orb: Math.round(best.orb * 100) / 100,
        applying: future < best.orb - 0.001,
      });
    }
  }
  return found;
}

export function crossAspects(
  left: Point[],
  right: Point[],
  laterLeft: Map<string, number>,
  laterRight: Map<string, number>,
): FoundAspect[] {
  const taggedLeft = left.map((point) => ({ ...point, id: `a:${point.id}` }));
  const taggedRight = right.map((point) => ({ ...point, id: `b:${point.id}` }));
  const later = new Map<string, number>();
  for (const [id, longitude] of laterLeft) later.set(`a:${id}`, longitude);
  for (const [id, longitude] of laterRight) later.set(`b:${id}`, longitude);
  return findAspects([...taggedLeft, ...taggedRight], later).filter(
    (aspect) => aspect.a.startsWith("a:") !== aspect.b.startsWith("a:"),
  );
}

export function houseOf(longitude: number, cusps: number[]): number | null {
  if (cusps.length !== 12) return null;
  const target = norm(longitude);
  for (let index = 0; index < 12; index += 1) {
    const start = cusps[index] ?? 0;
    const end = cusps[(index + 1) % 12] ?? 0;
    const span = norm(end - start);
    const offset = norm(target - start);
    if (offset < span || span === 0) return index + 1;
  }
  return 1;
}
