import { expect, it } from "vitest";
import { goBack, goForward, suggestedCharacter, withCharacterDefault } from "./flow";

const draft = {
  adult: null as boolean | null,
  gender: null,
  character: null,
  name: "",
  birthDate: "",
  birthTime: "",
  birthTimeKnown: false,
  placeLabel: "",
};

it("stops under 18 and suggests the opposite character", () => {
  expect(goForward("age", { ...draft, adult: false })).toBe("blocked");
  expect(goBack("blocked")).toBe("age");
  expect(suggestedCharacter("female")).toBe("dante");
  expect(suggestedCharacter("male")).toBe("luna");
  expect(suggestedCharacter("unspecified")).toBeNull();
  expect(
    withCharacterDefault({ ...draft, gender: "female", character: null }).character,
  ).toBe("dante");
});

it("walks the main path forward", () => {
  expect(goForward("welcome", draft)).toBe("age");
  expect(goForward("age", { ...draft, adult: true })).toBe("gender");
  expect(goForward("birth", draft)).toBe("consent");
});
