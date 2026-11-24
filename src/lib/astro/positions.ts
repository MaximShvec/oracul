import {
  Body,
  GeoMoonState,
  GeoVector,
  MakeTime,
  Rotation_EQJ_ECT,
  RotateVector,
  SiderealTime,
  SphereFromVector,
  Vector,
  e_tilt,
  type AstroTime,
} from "astronomy-engine";
import { norm, signedDelta } from "./angles";

export const PLANETS = [
  "sun",
  "moon",
  "mercury",
  "venus",
  "mars",
  "jupiter",
  "saturn",
  "uranus",
  "neptune",
  "pluto",
] as const;

export type PlanetName = (typeof PLANETS)[number];

const bodies: Record<PlanetName, Body> = {
  sun: Body.Sun,
  moon: Body.Moon,
  mercury: Body.Mercury,
  venus: Body.Venus,
  mars: Body.Mars,
  jupiter: Body.Jupiter,
  saturn: Body.Saturn,
  uranus: Body.Uranus,
  neptune: Body.Neptune,
  pluto: Body.Pluto,
};

export function eclipticLongitude(planet: PlanetName, time: AstroTime): number {
  const vector = GeoVector(bodies[planet], time, true);
  const ecliptic = RotateVector(Rotation_EQJ_ECT(time), vector);
  return norm(SphereFromVector(ecliptic).lon);
}

export function isRetrograde(planet: PlanetName, time: AstroTime): boolean {
  if (planet === "sun" || planet === "moon") return false;
  const later = MakeTime(new Date(time.date.getTime() + 6 * 3_600_000));
  return (
    signedDelta(eclipticLongitude(planet, time), eclipticLongitude(planet, later)) < 0
  );
}

/** Истинный северный узел: пересечение орбиты Луны с эклиптикой даты, с юга на север. */
export function trueNorthNode(time: AstroTime): number {
  const state = GeoMoonState(time);
  const rotation = Rotation_EQJ_ECT(time);
  const rotated = RotateVector(rotation, new Vector(state.x, state.y, state.z, time));
  const rotatedVelocity = RotateVector(
    rotation,
    new Vector(state.vx, state.vy, state.vz, time),
  );
  const hx = rotated.y * rotatedVelocity.z - rotated.z * rotatedVelocity.y;
  const hy = rotated.z * rotatedVelocity.x - rotated.x * rotatedVelocity.z;
  return norm((Math.atan2(hx, -hy) * 180) / Math.PI);
}

export function obliquityDegrees(time: AstroTime): number {
  return e_tilt(time).tobl;
}

/** Прямое восхождение меридиана, градусы. Долгота положительна на восток. */
export function ramcDegrees(time: AstroTime, longitudeEast: number): number {
  return norm(SiderealTime(time) * 15 + longitudeEast);
}

export function astroTime(date: Date): AstroTime {
  return MakeTime(date);
}
