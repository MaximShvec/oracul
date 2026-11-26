import { computeNatalChart, type NatalChart } from "@/lib/astro";

export function chartForBirth(input: {
  date: string;
  time: string | null;
  lat: number | null;
  lon: number | null;
  tz: string | null;
  fallbackTz: string;
}): { chart: NatalChart; timeIgnored: boolean } {
  const placed = input.lat != null && input.lon != null && Boolean(input.tz);
  const timeIgnored = Boolean(input.time) && !placed;
  const chart = computeNatalChart({
    date: input.date,
    time: placed ? input.time : null,
    tz: placed ? (input.tz as string) : input.fallbackTz || "America/Sao_Paulo",
    lat: placed ? (input.lat as number) : 0,
    lon: placed ? (input.lon as number) : 0,
  });
  return { chart, timeIgnored };
}
