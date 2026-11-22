import packageJson from "../../../package.json";

export const appVersion: string = packageJson.version;

export {
  characterIdSchema,
  characterIds,
  genderSchema,
  genders,
  localeSchema,
  onboardingGaps,
  patchMeSchema,
} from "./profile";
export type { CharacterId, Gender, OnboardingState, PatchMeInput } from "./profile";
export { sunSign, sunSigns } from "./sun-sign";
export type { SunSign } from "./sun-sign";
