import { expect, it } from "vitest";
import { patchMeSchema } from "./profile";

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
