import type { BodyPlacement, NatalChart } from "@/lib/astro";
import type { NatalSection } from "@/lib/shared/natal";

const sectionBodies: Record<NatalSection, string[]> = {
  sun: ["sun"],
  moon: ["moon"],
  ascendant: ["ascendant"],
  mercury: ["mercury"],
  venus: ["venus"],
  mars: ["mars"],
  jupiter_saturn: ["jupiter", "saturn"],
  outer_planets: ["uranus", "neptune", "pluto"],
  houses: [],
  aspects: [],
  summary: ["sun", "moon", "ascendant"],
};

function positionLine(body: BodyPlacement): string {
  const degrees = Math.floor(body.degree);
  const minutes = Math.round((body.degree - degrees) * 60);
  const house = body.house === null ? "" : ` house ${body.house}`;
  const flags = [
    body.retrograde ? "retrograde" : "",
    body.approximate ? "approximate" : "",
  ].filter(Boolean);
  const suffix = flags.length > 0 ? ` ${flags.join(" ")}` : "";
  return `${body.id}: ${body.sign} ${degrees}°${String(minutes).padStart(2, "0")}'${house}${suffix}`;
}

function aspectLine(chart: NatalChart, ids: string[] | null): string[] {
  const relevant = chart.aspects.filter((aspect) => {
    if (!ids) return true;
    return ids.includes(aspect.a) || ids.includes(aspect.b);
  });
  const ranked = [...relevant].sort((left, right) => left.orb - right.orb);
  const chosen = ids ? ranked : ranked.slice(0, 8);
  return chosen.map(
    (aspect) =>
      `${aspect.a} ${aspect.type} ${aspect.b} (orb ${aspect.orb}°, ${aspect.applying ? "applying" : "separating"})`,
  );
}

export function formatNatalData(chart: NatalChart, section: NatalSection): string {
  const ids = sectionBodies[section];
  const lines = [
    `NATAL CHART (${chart.houseSystem ?? "no houses"}, birth time ${chart.timeKnown ? "known" : "unknown"}):`,
  ];
  if (section === "houses") {
    chart.houses.forEach((cusp, index) => {
      lines.push(`house ${index + 1} cusp: ${cusp}`);
    });
    for (const body of chart.bodies) lines.push(positionLine(body));
  } else if (section === "aspects") {
    lines.push(...aspectLine(chart, null));
  } else {
    for (const body of chart.bodies) {
      if (ids.includes(body.id)) lines.push(positionLine(body));
    }
    if (section === "summary" && chart.ascendant === null) {
      lines.push("Ascendant: unknown (birth time missing)");
    }
    const aspects = aspectLine(chart, ids);
    if (section === "summary") lines.push(...aspects.slice(0, 3));
    else lines.push(...aspects);
  }
  const elements = chart.elements;
  lines.push(
    `Elements: fire ${elements.fire}, earth ${elements.earth}, air ${elements.air}, water ${elements.water}. Dominant: ${chart.dominantElement}, ${chart.dominantModality}`,
  );
  return lines.join("\n");
}

/** Сдвигает близкие точки по кругу, чтобы подписи не сели друг на друга. */
export function separateLongitudes(
  points: { id: string; longitude: number }[],
  gap = 8,
): { id: string; longitude: number }[] {
  if (points.length === 0) return [];
  const sorted = [...points].sort((left, right) => left.longitude - right.longitude);
  const placed = sorted.map((point) => point.longitude);
  for (let pass = 0; pass < sorted.length; pass += 1) {
    for (let index = 0; index < placed.length; index += 1) {
      const next = (index + 1) % placed.length;
      const current = placed[index] ?? 0;
      const following = placed[next] ?? 0;
      let distance = following - current;
      if (next === 0) distance += 360;
      if (distance >= gap) continue;
      const push = (gap - distance) / 2;
      placed[index] = current - push;
      placed[next] = following + (next === 0 ? push - 360 : push);
    }
  }
  return sorted.map((point, index) => ({
    id: point.id,
    longitude: ((placed[index] ?? point.longitude) + 360) % 360,
  }));
}
