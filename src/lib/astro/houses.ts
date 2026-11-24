import { norm } from "./angles";

const DEG = Math.PI / 180;

export type HouseSystem = "placidus" | "whole_sign";

function ascendant(ramc: number, obliquity: number, latitude: number): number {
  const ramcRad = ramc * DEG;
  const obliquityRad = obliquity * DEG;
  const latitudeRad = latitude * DEG;
  const longitude = Math.atan2(
    Math.cos(ramcRad),
    -(
      Math.sin(ramcRad) * Math.cos(obliquityRad) +
      Math.tan(latitudeRad) * Math.sin(obliquityRad)
    ),
  );
  return norm((longitude * 180) / Math.PI);
}

function midheaven(ramc: number, obliquity: number): number {
  const ramcRad = ramc * DEG;
  const obliquityRad = obliquity * DEG;
  const longitude = Math.atan2(
    Math.sin(ramcRad),
    Math.cos(ramcRad) * Math.cos(obliquityRad),
  );
  return norm((longitude * 180) / Math.PI);
}

function placidusIntermediate(
  house: 2 | 3 | 11 | 12,
  ramc: number,
  obliquity: number,
  latitude: number,
): number {
  const interval =
    house === 11
      ? ramc + 30
      : house === 12
        ? ramc + 60
        : house === 2
          ? ramc + 120
          : ramc + 150;
  const ratio = house === 11 || house === 3 ? 1 / 3 : 2 / 3;
  const intervalRad = interval * DEG;
  const obliquityRad = obliquity * DEG;
  const latitudeRad = latitude * DEG;
  // Упрощение шагов 5–6 формулы Манкаси: arcsin там выходит за ±1.
  const m = Math.atan((ratio * Math.tan(latitudeRad)) / Math.cos(intervalRad));
  const longitude = Math.atan(
    (Math.tan(intervalRad) * Math.cos(m)) / Math.cos(m + obliquityRad),
  );
  return norm((longitude * 180) / Math.PI + 180);
}

function foldForward(previous: number, current: number): number {
  if (current < previous) {
    return Math.abs(current - previous) >= 180 ? current : norm(current + 180);
  }
  return current - previous < 180 ? current : norm(current + 180);
}

/** 12 куспидов, индекс 0 — дом I. При |широта| > 66 Placidus не используется. */
export function houseCusps(input: {
  ramc: number;
  obliquity: number;
  latitude: number;
  system: HouseSystem;
}): { system: HouseSystem; ascendant: number; mc: number; cusps: number[] } {
  const asc = ascendant(input.ramc, input.obliquity, input.latitude);
  const mc = midheaven(input.ramc, input.obliquity);
  if (input.system === "whole_sign" || Math.abs(input.latitude) > 66) {
    const start = Math.floor(asc / 30) * 30;
    return {
      system: "whole_sign",
      ascendant: asc,
      mc,
      cusps: Array.from({ length: 12 }, (_, index) => norm(start + index * 30)),
    };
  }

  const raw = {
    2: placidusIntermediate(2, input.ramc, input.obliquity, input.latitude),
    3: placidusIntermediate(3, input.ramc, input.obliquity, input.latitude),
    11: placidusIntermediate(11, input.ramc, input.obliquity, input.latitude),
    12: placidusIntermediate(12, input.ramc, input.obliquity, input.latitude),
  };
  const c1 = asc;
  const c2 = foldForward(c1, raw[2]);
  const c3 = foldForward(c1, raw[3]);
  const c4 = norm(mc + 180);
  const c10 = mc;
  const c11 = foldForward(c10, raw[11]);
  const c12 = foldForward(c10, raw[12]);
  const c5 = foldForward(c4, norm(c11 + 180));
  const c6 = foldForward(c4, norm(c12 + 180));
  const c7 = norm(asc + 180);
  const c8 = foldForward(c7, norm(c2 + 180));
  const c9 = foldForward(c7, norm(c3 + 180));
  return {
    system: "placidus",
    ascendant: asc,
    mc,
    cusps: [c1, c2, c3, c4, c5, c6, c7, c8, c9, c10, c11, c12],
  };
}
