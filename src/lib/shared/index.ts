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
export {
  assetUrl,
  avatarStates,
  characters,
  clipsFor,
  parseCharacterManifest,
  posterFor,
  transientAvatarStates,
} from "./characters";
export type {
  AvatarClip,
  AvatarState,
  CharacterConfig,
  CharacterManifest,
} from "./characters";
export { sunSign, sunSigns } from "./sun-sign";
export type { SunSign } from "./sun-sign";
export {
  COMPAT_COST,
  PARTNER_LIMIT,
  compatRequestSchema,
  partnerInputSchema,
  partnerPatchSchema,
} from "./compat";
export type {
  PartnerInput,
  PartnerPatch,
  PartnerView,
  SynastryAspectView,
  SynastryView,
} from "./compat";
export {
  drawRequestSchema,
  drawnCardSchema,
  drawnReadingSchema,
  readingIdSchema,
  readingListItemSchema,
  spreadIdSchema,
  spreadIds,
  tarotBackPath,
  tarotFacePath,
} from "./tarot";
export type { DrawRequest, DrawnCardView, DrawnReading, ReadingListItem, SpreadId } from "./tarot";
