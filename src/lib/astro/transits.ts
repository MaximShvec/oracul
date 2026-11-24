import { MakeTime } from "astronomy-engine";
import { findAspects, type FoundAspect, type Point } from "./aspects";
import type { NatalChart } from "./chart";
import { PLANETS, eclipticLongitude, trueNorthNode } from "./positions";
import { skyLongitudes } from "./synastry";

export type TransitSnapshot = {
  date: string;
  bodies: { id: string; longitude: number }[];
  toNatal: FoundAspect[];
};

export function computeTransits(date: Date, natal?: NatalChart): TransitSnapshot {
  const later = MakeTime(new Date(date.getTime() + 3_600_000));
  const now = skyLongitudes(date);
  const next = new Map<string, number>();
  for (const planet of PLANETS) next.set(planet, eclipticLongitude(planet, later));
  next.set("north_node", trueNorthNode(later));

  const transitPoints: Point[] = [...now.entries()].map(([id, longitude]) => ({
    id,
    longitude,
  }));
  let toNatal: FoundAspect[] = [];
  if (natal) {
    const natalPoints: Point[] = natal.bodies
      .filter((body) => body.id !== "midheaven")
      .map((body) => ({ id: `natal:${body.id}`, longitude: body.longitude }));
    const moving = transitPoints.map((point) => ({
      ...point,
      id: `transit:${point.id}`,
    }));
    const laterMap = new Map<string, number>();
    for (const [id, longitude] of next) laterMap.set(`transit:${id}`, longitude);
    for (const point of natalPoints) laterMap.set(point.id, point.longitude);
    toNatal = findAspects([...moving, ...natalPoints], laterMap).filter(
      (aspect) => aspect.a.startsWith("transit:") !== aspect.b.startsWith("transit:"),
    );
  }

  return {
    date: date.toISOString().slice(0, 10),
    bodies: transitPoints.map((point) => ({
      id: point.id,
      longitude: Math.round(point.longitude * 1000) / 1000,
    })),
    toNatal,
  };
}
