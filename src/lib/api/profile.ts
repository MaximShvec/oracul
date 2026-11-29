import "server-only";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { sunSign, type PatchMeInput, type SunSign } from "@/lib/shared";

type ProfileRow = typeof profiles.$inferSelect;

export type ProfileDto = {
  id: string;
  displayName: string | null;
  gender: string | null;
  locale: string;
  timezone: string | null;
  birthDate: string | null;
  birthTime: string | null;
  birthTimeKnown: boolean;
  birthPlace: string | null;
  birthLat: number | null;
  birthLon: number | null;
  birthTz: string | null;
  defaultCharacter: string | null;
  adultConfirmedAt: string | null;
  termsAcceptedAt: string | null;
  marketingOptIn: boolean;
  onboardingCompleted: boolean;
  sunSign: SunSign | null;
  pushTime: string;
  pwaInstalled: boolean;
  createdAt: string;
  updatedAt: string;
};

function iso(value: Date | null): string | null {
  return value ? value.toISOString() : null;
}

export function toProfileDto(row: ProfileRow): ProfileDto {
  return {
    id: row.id,
    displayName: row.displayName,
    gender: row.gender,
    locale: row.locale,
    timezone: row.timezone,
    birthDate: row.birthDate,
    birthTime: row.birthTime,
    birthTimeKnown: row.birthTimeKnown,
    birthPlace: row.birthPlace,
    birthLat: row.birthLat,
    birthLon: row.birthLon,
    birthTz: row.birthTz,
    defaultCharacter: row.defaultCharacter,
    adultConfirmedAt: iso(row.adultConfirmedAt),
    termsAcceptedAt: iso(row.termsAcceptedAt),
    marketingOptIn: row.marketingOptIn,
    onboardingCompleted: row.onboardingCompleted,
    sunSign: sunSign(row.birthDate),
    pushTime: row.pushTime,
    pwaInstalled: row.pwaInstalledAt !== null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function loadProfile(userId: string): Promise<ProfileDto | null> {
  const rows = await getDb()
    .select()
    .from(profiles)
    .where(eq(profiles.id, userId))
    .limit(1);
  const row = rows[0];
  return row ? toProfileDto(row) : null;
}

export async function updateProfile(
  userId: string,
  patch: PatchMeInput,
): Promise<ProfileDto | null> {
  const values: Partial<typeof profiles.$inferInsert> = {};
  if (patch.displayName !== undefined) values.displayName = patch.displayName;
  if (patch.gender !== undefined) values.gender = patch.gender;
  if (patch.locale !== undefined) values.locale = patch.locale;
  if (patch.timezone !== undefined) values.timezone = patch.timezone;
  if (patch.birthDate !== undefined) values.birthDate = patch.birthDate;
  if (patch.birthTime !== undefined) values.birthTime = patch.birthTime;
  if (patch.birthTimeKnown !== undefined) values.birthTimeKnown = patch.birthTimeKnown;
  if (patch.birthPlace !== undefined) values.birthPlace = patch.birthPlace;
  if (patch.birthLat !== undefined) values.birthLat = patch.birthLat;
  if (patch.birthLon !== undefined) values.birthLon = patch.birthLon;
  if (patch.birthTz !== undefined) values.birthTz = patch.birthTz;
  if (patch.defaultCharacter !== undefined)
    values.defaultCharacter = patch.defaultCharacter;
  if (patch.marketingOptIn !== undefined) values.marketingOptIn = patch.marketingOptIn;
  if (patch.pushTime !== undefined) values.pushTime = patch.pushTime;
  if (patch.adultConfirmed === true) values.adultConfirmedAt = new Date();
  if (patch.termsAccepted === true) values.termsAcceptedAt = new Date();
  if (patch.onboardingCompleted === true) values.onboardingCompleted = true;
  if (patch.pwaInstalled === true) values.pwaInstalledAt = new Date();

  if (Object.keys(values).length === 0) {
    return loadProfile(userId);
  }

  values.updatedAt = new Date();
  const rows = await getDb()
    .update(profiles)
    .set(values)
    .where(eq(profiles.id, userId))
    .returning();
  const row = rows[0];
  return row ? toProfileDto(row) : null;
}
