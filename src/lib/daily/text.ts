import { findAspects, type FoundAspect } from "@/lib/astro/aspects";
import { SIGNS, degreeInSign, norm, signOf, type SignName } from "@/lib/astro/angles";
import type { TransitSnapshot } from "@/lib/astro";

const NATAL_ASPECT_LIMIT = 6;
const SKY_ASPECT_LIMIT = 6;
const PERSONAL_BODIES = ["sun", "moon", "mercury", "venus", "mars"];

function position(longitude: number): string {
  const degrees = Math.floor(degreeInSign(longitude));
  const minutes = Math.round((degreeInSign(longitude) - degrees) * 60);
  return `${signOf(longitude)} ${degrees}°${String(minutes).padStart(2, "0")}'`;
}

function bare(id: string): string {
  return id.replace(/^(transit|natal):/, "");
}

/** Небо дня для гороскопа знака. Дома считаются от знака как от первого (целые знаки). */
export function formatSkyForSign(snapshot: TransitSnapshot, sign: SignName): string {
  const start = SIGNS.indexOf(sign) * 30;
  const bodies = snapshot.bodies.map((body) => {
    const house = Math.floor(norm(body.longitude - start) / 30) + 1;
    return `${body.id}: ${position(body.longitude)}, house ${house} from ${sign}`;
  });
  const aspects = findAspects(snapshot.bodies, new Map())
    .sort((left, right) => left.orb - right.orb)
    .slice(0, SKY_ASPECT_LIMIT)
    .map((aspect) => `${aspect.a} ${aspect.type} ${aspect.b} (orb ${aspect.orb}°)`);
  return [
    `Sky on ${snapshot.date}, ${sign} counted as the 1st house.`,
    ...bodies,
    "Tightest aspects in the sky:",
    ...(aspects.length > 0 ? aspects : ["none"]),
  ].join("\n");
}

function natalAspectLine(aspect: FoundAspect): string {
  const transitFirst = aspect.a.startsWith("transit:");
  const transit = bare(transitFirst ? aspect.a : aspect.b);
  const natal = bare(transitFirst ? aspect.b : aspect.a);
  const motion = aspect.applying ? "applying" : "separating";
  return `transit ${transit} ${aspect.type} natal ${natal} (orb ${aspect.orb}°, ${motion})`;
}

/** Данные для личного послания: небо дня и его аспекты к карте человека. */
export function formatTransitsToNatal(snapshot: TransitSnapshot): string {
  const sky = snapshot.bodies
    .filter((body) => PERSONAL_BODIES.includes(body.id))
    .map((body) => `${body.id}: ${position(body.longitude)}`);
  const aspects = [...snapshot.toNatal]
    .sort((left, right) => left.orb - right.orb)
    .slice(0, NATAL_ASPECT_LIMIT)
    .map(natalAspectLine);
  return [
    `TRANSITS for ${snapshot.date}.`,
    "Sky today:",
    ...sky,
    "TRANSITS TO THE USER'S NATAL CHART (tightest first):",
    ...(aspects.length > 0
      ? aspects
      : ["none within orb. Speak about the transit Moon sign instead."]),
  ].join("\n");
}
