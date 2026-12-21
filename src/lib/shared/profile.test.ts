import { expect, it } from "vitest";
import { isPlausibleBirthDate, onboardingGaps, patchMeSchema } from "./profile";

it("accepts a partial profile patch", () => {
  const parsed = patchMeSchema.parse({
    displayName: " Ana ",
    gender: "female",
    birthDate: "1994-03-21",
    birthTime: null,
    birthLat: -23.55,
    birthLon: -46.63,
  });
  expect(parsed.displayName).toBe("Ana");
  expect(parsed.birthTime).toBeNull();
});

it("rejects an unknown gender and a bad date", () => {
  expect(patchMeSchema.safeParse({ gender: "other" }).success).toBe(false);
  expect(patchMeSchema.safeParse({ birthDate: "21/03/1994" }).success).toBe(false);
  expect(patchMeSchema.safeParse({ birthLat: 120 }).success).toBe(false);
});

it("lists what is missing before onboarding can complete", () => {
  expect(onboardingGaps({})).toEqual([
    "displayName",
    "gender",
    "defaultCharacter",
    "birthDate",
    "adultConfirmed",
    "termsAccepted",
  ]);
  expect(
    onboardingGaps({
      displayName: "Ana",
      gender: "female",
      defaultCharacter: "luna",
      birthDate: "1994-03-21",
      adultConfirmed: true,
      termsAccepted: true,
    }),
  ).toEqual([]);
});

it("rejects birth dates in the future or before 1900", () => {
  const now = new Date("2026-12-21T12:00:00Z");
  expect(isPlausibleBirthDate("1992-03-14", now)).toBe(true);
  expect(isPlausibleBirthDate("2026-12-22", now)).toBe(true);
  expect(isPlausibleBirthDate("2027-01-05", now)).toBe(false);
  expect(isPlausibleBirthDate("1899-12-31", now)).toBe(false);
  expect(isPlausibleBirthDate("", now)).toBe(false);
  expect(patchMeSchema.safeParse({ birthDate: "3000-01-01" }).success).toBe(false);
});
