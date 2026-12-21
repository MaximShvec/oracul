import { z } from "zod";
import { locales } from "@/i18n";

export const characterIds = ["luna", "dante"] as const;
export const genders = ["female", "male", "unspecified"] as const;

export const characterIdSchema = z.enum(characterIds);
export const genderSchema = z.enum(genders);
export type CharacterId = z.infer<typeof characterIdSchema>;
export type Gender = z.infer<typeof genderSchema>;
export const localeSchema = z.enum(locales);

const clockTime = z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/);

/** Дата рождения: не раньше 1900 года и не в будущем (сутки запаса на часовые пояса). */
export function isPlausibleBirthDate(value: string, now = new Date()): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const latest = new Date(now.getTime() + 86_400_000).toISOString().slice(0, 10);
  return value >= "1900-01-01" && value <= latest;
}

export const birthDateSchema = z.iso
  .date()
  .refine((value) => isPlausibleBirthDate(value), "birth date out of range");

export const patchMeSchema = z
  .object({
    displayName: z.string().trim().min(1).max(80),
    gender: genderSchema,
    locale: localeSchema,
    timezone: z.string().trim().min(1).max(80),
    birthDate: birthDateSchema,
    birthTime: clockTime.nullable(),
    birthTimeKnown: z.boolean(),
    birthPlace: z.string().trim().max(200).nullable(),
    birthLat: z.number().gte(-90).lte(90).nullable(),
    birthLon: z.number().gte(-180).lte(180).nullable(),
    birthTz: z.string().trim().min(1).max(80).nullable(),
    defaultCharacter: characterIdSchema,
    adultConfirmed: z.literal(true),
    termsAccepted: z.literal(true),
    marketingOptIn: z.boolean(),
    pushTime: clockTime,
    onboardingCompleted: z.literal(true),
    pwaInstalled: z.literal(true),
  })
  .partial();

export type PatchMeInput = z.infer<typeof patchMeSchema>;

export type OnboardingState = {
  displayName?: string | null;
  gender?: string | null;
  defaultCharacter?: string | null;
  birthDate?: string | null;
  adultConfirmed?: boolean;
  termsAccepted?: boolean;
};

// Fields that must be present before onboarding may be marked complete (FR-1.2 - FR-1.7).
export function onboardingGaps(state: OnboardingState): string[] {
  const gaps: string[] = [];
  if (!state.displayName) gaps.push("displayName");
  if (!state.gender) gaps.push("gender");
  if (!state.defaultCharacter) gaps.push("defaultCharacter");
  if (!state.birthDate) gaps.push("birthDate");
  if (!state.adultConfirmed) gaps.push("adultConfirmed");
  if (!state.termsAccepted) gaps.push("termsAccepted");
  return gaps;
}
