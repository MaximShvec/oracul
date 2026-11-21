import packageJson from "../../../package.json";

export const appVersion: string = packageJson.version;

export {
  characterIdSchema,
  characterIds,
  genderSchema,
  genders,
  localeSchema,
  patchMeSchema,
} from "./profile";
export type { PatchMeInput } from "./profile";
