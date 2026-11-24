import type { AstroTime } from "astronomy-engine";
import {
  degreeInSign,
  signElement,
  signModality,
  signOf,
  type ElementName,
  type ModalityName,
  type SignName,
} from "./angles";
import { findAspects, houseOf, type FoundAspect, type Point } from "./aspects";
import { houseCusps, type HouseSystem } from "./houses";
import {
  PLANETS,
  astroTime,
  eclipticLongitude,
  isRetrograde,
  obliquityDegrees,
  ramcDegrees,
  trueNorthNode,
  type PlanetName,
} from "./positions";
import { resolveLocalTime } from "./time";
import { engineVersion } from "./version";

export type BodyPlacement = {
  id: PlanetName | "north_node" | "ascendant" | "midheaven";
  longitude: number;
  sign: SignName;
  degree: number;
  retrograde: boolean;
  house: number | null;
  approximate: boolean;
};

export type NatalChart = {
  engineVersion: string;
  timeKnown: boolean;
  utc: string;
  warning: "gap" | "ambiguous" | null;
  houseSystem: HouseSystem | null;
  ascendant: number | null;
  mc: number | null;
  houses: number[];
  bodies: BodyPlacement[];
  aspects: FoundAspect[];
  elements: Record<ElementName, number>;
  modalities: Record<ModalityName, number>;
  dominantElement: ElementName;
  dominantModality: ModalityName;
};

export type NatalInput = {
  date: string;
  time?: string | null;
  tz: string;
  lat: number;
  lon: number;
  houseSystem?: HouseSystem;
};

function placement(
  id: BodyPlacement["id"],
  longitude: number,
  retrograde: boolean,
  houses: number[],
  approximate: boolean,
): BodyPlacement {
  const sign = signOf(longitude);
  return {
    id,
    longitude: Math.round(longitude * 1000) / 1000,
    sign,
    degree: Math.round(degreeInSign(longitude) * 1000) / 1000,
    retrograde,
    house: houseOf(longitude, houses),
    approximate,
  };
}

function tally(chartBodies: BodyPlacement[], ascendantSign: SignName | null) {
  const elements: Record<ElementName, number> = { fire: 0, earth: 0, air: 0, water: 0 };
  const modalities: Record<ModalityName, number> = { cardinal: 0, fixed: 0, mutable: 0 };
  const signs = chartBodies
    .filter((body) => body.id !== "north_node")
    .map((body) => body.sign);
  if (ascendantSign) signs.push(ascendantSign);
  for (const sign of signs) {
    elements[signElement(sign)] += 1;
    modalities[signModality(sign)] += 1;
  }
  const dominantElement =
    (Object.entries(elements).sort((a, b) => b[1] - a[1])[0]?.[0] as ElementName) ??
    "fire";
  const dominantModality =
    (Object.entries(modalities).sort((a, b) => b[1] - a[1])[0]?.[0] as ModalityName) ??
    "cardinal";
  return { elements, modalities, dominantElement, dominantModality };
}

function longitudesAt(time: AstroTime): Map<string, number> {
  const map = new Map<string, number>();
  for (const planet of PLANETS) map.set(planet, eclipticLongitude(planet, time));
  map.set("north_node", trueNorthNode(time));
  return map;
}

export function computeNatalChart(input: NatalInput): NatalChart {
  const timeKnown = Boolean(input.time);
  const resolved = resolveLocalTime({
    date: input.date,
    time: input.time ?? "12:00",
    timeZone: input.tz,
  });
  const time = astroTime(resolved.utc);
  const now = longitudesAt(time);
  const later = longitudesAt(astroTime(new Date(resolved.utc.getTime() + 3_600_000)));

  let houseSystem: HouseSystem | null = null;
  let ascendant: number | null = null;
  let mc: number | null = null;
  let houses: number[] = [];
  if (timeKnown) {
    const built = houseCusps({
      ramc: ramcDegrees(time, input.lon),
      obliquity: obliquityDegrees(time),
      latitude: input.lat,
      system: input.houseSystem ?? "placidus",
    });
    houseSystem = built.system;
    ascendant = Math.round(built.ascendant * 1000) / 1000;
    mc = Math.round(built.mc * 1000) / 1000;
    houses = built.cusps.map((cusp) => Math.round(cusp * 1000) / 1000);
  }

  const bodies = PLANETS.map((planet) =>
    placement(
      planet,
      now.get(planet) ?? 0,
      isRetrograde(planet, time),
      houses,
      !timeKnown && planet === "moon",
    ),
  );
  bodies.push(placement("north_node", now.get("north_node") ?? 0, true, houses, false));
  if (ascendant !== null) {
    bodies.push(placement("ascendant", ascendant, false, houses, false));
  }
  if (mc !== null) bodies.push(placement("midheaven", mc, false, houses, false));

  const points: Point[] = bodies
    .filter((body) => body.id !== "ascendant" && body.id !== "midheaven")
    .map((body) => ({ id: body.id, longitude: body.longitude }));
  if (ascendant !== null) points.push({ id: "ascendant", longitude: ascendant });
  if (mc !== null) points.push({ id: "midheaven", longitude: mc });
  if (ascendant !== null) later.set("ascendant", ascendant);
  if (mc !== null) later.set("midheaven", mc);

  const ascSign = ascendant === null ? null : signOf(ascendant);
  const counts = tally(
    bodies.filter((body) => body.id !== "ascendant" && body.id !== "midheaven"),
    ascSign,
  );

  return {
    engineVersion,
    timeKnown,
    utc: resolved.utc.toISOString(),
    warning: timeKnown ? resolved.warning : null,
    houseSystem,
    ascendant,
    mc,
    houses,
    bodies,
    aspects: findAspects(points, later),
    ...counts,
  };
}
