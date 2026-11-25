import "server-only";
import { createHash } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { computeNatalChart, engineVersion, type NatalChart } from "@/lib/astro";
import { getDb } from "@/lib/db";
import { natalCharts, natalInterpretations, profiles } from "@/lib/db/schema";
import type { CharacterId } from "@/lib/shared/profile";
import type { NatalSection } from "@/lib/shared/natal";

export type LoadedNatal =
  | { status: "incomplete"; missing: ("date" | "place")[] }
  | { status: "ready"; chart: NatalChart; place: string | null };

function inputHash(input: {
  date: string;
  time: string | null;
  tz: string;
  lat: number;
  lon: number;
}): string {
  return createHash("sha256")
    .update(JSON.stringify({ ...input, engineVersion }))
    .digest("hex");
}

function readableChart(value: unknown): NatalChart | null {
  if (!value || typeof value !== "object") return null;
  const chart = value as NatalChart;
  if (!Array.isArray(chart.bodies) || !Array.isArray(chart.aspects)) return null;
  return chart;
}

export async function loadNatalChart(userId: string): Promise<LoadedNatal> {
  const db = getDb();
  const rows = await db.select().from(profiles).where(eq(profiles.id, userId)).limit(1);
  const profile = rows[0];
  const missing: ("date" | "place")[] = [];
  if (!profile?.birthDate) missing.push("date");
  if (profile?.birthLat == null || profile.birthLon == null || !profile.birthTz) {
    missing.push("place");
  }
  if (!profile || missing.length > 0) {
    return { status: "incomplete", missing };
  }

  const time =
    profile.birthTimeKnown && profile.birthTime ? profile.birthTime.slice(0, 5) : null;
  const input = {
    date: profile.birthDate as string,
    time,
    tz: profile.birthTz as string,
    lat: profile.birthLat as number,
    lon: profile.birthLon as number,
  };
  const hash = inputHash(input);
  const cached = await db
    .select()
    .from(natalCharts)
    .where(eq(natalCharts.userId, userId))
    .limit(1);
  const hit = cached[0];
  const stored = hit && hit.inputHash === hash ? readableChart(hit.data) : null;
  if (hit && stored && hit.engineVersion === engineVersion) {
    return { status: "ready", chart: stored, place: profile.birthPlace };
  }

  const chart = computeNatalChart(input);
  await db
    .insert(natalCharts)
    .values({ userId, inputHash: hash, data: chart, engineVersion })
    .onConflictDoUpdate({
      target: natalCharts.userId,
      set: {
        inputHash: hash,
        data: chart,
        engineVersion,
        computedAt: new Date(),
      },
    });
  await db.delete(natalInterpretations).where(eq(natalInterpretations.userId, userId));
  return { status: "ready", chart, place: profile.birthPlace };
}

export async function readInterpretation(input: {
  userId: string;
  section: NatalSection;
  locale: string;
  characterId: CharacterId;
}): Promise<string | null> {
  const rows = await getDb()
    .select({ content: natalInterpretations.content })
    .from(natalInterpretations)
    .where(
      and(
        eq(natalInterpretations.userId, input.userId),
        eq(natalInterpretations.section, input.section),
        eq(natalInterpretations.locale, input.locale),
        eq(natalInterpretations.characterId, input.characterId),
      ),
    )
    .limit(1);
  return rows[0]?.content ?? null;
}

export async function saveInterpretation(input: {
  userId: string;
  section: NatalSection;
  locale: string;
  characterId: CharacterId;
  content: string;
}): Promise<void> {
  await getDb()
    .insert(natalInterpretations)
    .values(input)
    .onConflictDoUpdate({
      target: [
        natalInterpretations.userId,
        natalInterpretations.section,
        natalInterpretations.locale,
        natalInterpretations.characterId,
      ],
      set: { content: input.content, createdAt: new Date() },
    });
}
