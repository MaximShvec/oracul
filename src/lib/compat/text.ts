import type { FoundAspect, NatalChart } from "@/lib/astro";
import { computeSynastry, keyAspects } from "@/lib/astro";
import type { SynastryAspectView, SynastryView } from "@/lib/shared/compat";

function sunSign(chart: NatalChart): string {
  return chart.bodies.find((body) => body.id === "sun")?.sign ?? "aries";
}

function sunLine(chart: NatalChart): string {
  const sun = chart.bodies.find((body) => body.id === "sun");
  if (!sun) return "unknown";
  const degrees = Math.floor(sun.degree);
  const minutes = Math.round((sun.degree - degrees) * 60);
  return `${sun.sign} ${degrees}°${String(minutes).padStart(2, "0")}'`;
}

function ascLine(label: string, chart: NatalChart): string {
  const asc = chart.bodies.find((body) => body.id === "ascendant");
  if (!asc) return `${label} Ascendant: unknown`;
  return `${label} Ascendant: ${asc.sign}`;
}

function bodyOf(id: string): { side: "user" | "partner"; body: string } {
  if (id.startsWith("b:")) return { side: "partner", body: id.slice(2) };
  return { side: "user", body: id.replace(/^a:/, "") };
}

function aspectLine(aspect: FoundAspect): string {
  const left = bodyOf(aspect.a);
  const right = bodyOf(aspect.b);
  const user = left.side === "user" ? left : right;
  const partner = left.side === "partner" ? left : right;
  const motion = aspect.applying ? "applying" : "separating";
  return `user ${user.body} ${aspect.type} partner ${partner.body} (orb ${aspect.orb}°, ${motion})`;
}

function elementBlock(user: NatalChart, partner: NatalChart): string[] {
  const line = (label: string, chart: NatalChart) => {
    const elements = chart.elements;
    return `${label} elements: fire ${elements.fire}, earth ${elements.earth}, air ${elements.air}, water ${elements.water}. Dominant: ${chart.dominantElement}.`;
  };
  const match =
    user.dominantElement === partner.dominantElement
      ? `Element match: both dominant ${user.dominantElement}.`
      : `Element match: user ${user.dominantElement}, partner ${partner.dominantElement}.`;
  return [line("User", user), line("Partner", partner), match];
}

export function formatSynastry(input: {
  userName: string;
  partnerName: string;
  user: NatalChart;
  partner: NatalChart;
  partnerTimeWithoutPlace: boolean;
}): { text: string; view: SynastryView } {
  const synastry = computeSynastry(input.user, input.partner);
  const keys = keyAspects(synastry.aspects);
  const keyIds = new Set(keys.map((aspect) => `${aspect.a}|${aspect.type}|${aspect.b}`));
  const others = synastry.aspects
    .filter((aspect) => !keyIds.has(`${aspect.a}|${aspect.type}|${aspect.b}`))
    .sort((left, right) => left.orb - right.orb)
    .slice(0, 8);
  const aspects: SynastryAspectView[] = keys.map((aspect) => {
    const left = bodyOf(aspect.a);
    const right = bodyOf(aspect.b);
    const user = left.side === "user" ? left : right;
    const partner = left.side === "partner" ? left : right;
    return {
      userBody: user.body,
      partnerBody: partner.body,
      type: aspect.type,
      orb: aspect.orb,
    };
  });
  const lines = [
    `SYNASTRY between ${input.userName} and ${input.partnerName}.`,
    `Score ${synastry.score}/100. This number is fixed. Do not change it.`,
    `User Sun: ${sunLine(input.user)}`,
    `Partner Sun: ${sunLine(input.partner)}`,
    ascLine("User", input.user),
    ascLine("Partner", input.partner),
    ...elementBlock(input.user, input.partner),
    "KEY ASPECTS (mention each of these by name):",
    ...(keys.length > 0 ? keys.map(aspectLine) : ["none"]),
    "OTHER ASPECTS:",
    ...(others.length > 0 ? others.map(aspectLine) : ["none"]),
  ];
  if (input.partnerTimeWithoutPlace) {
    lines.push(
      "Partner birth time is stored without a city, so the Moon is for local noon and there is no Ascendant.",
    );
  }
  return {
    text: lines.join("\n"),
    view: {
      score: synastry.score,
      userSign: sunSign(input.user),
      partnerSign: sunSign(input.partner),
      userName: input.userName,
      partnerName: input.partnerName,
      aspects,
    },
  };
}
