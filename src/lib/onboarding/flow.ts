import { characterIds, genders, type CharacterId, type Gender } from "@/lib/shared";
import { isPlausibleBirthDate } from "@/lib/shared/profile";

export type { CharacterId, Gender };

export const onboardingSteps = [
  "welcome",
  "age",
  "blocked",
  "gender",
  "character",
  "name",
  "birth",
  "consent",
] as const;

export type OnboardingStep = (typeof onboardingSteps)[number];

export type OnboardingDraft = {
  adult: boolean | null;
  gender: Gender | null;
  character: CharacterId | null;
  name: string;
  birthDate: string;
  birthTime: string;
  birthTimeKnown: boolean;
  placeLabel: string;
};

export function suggestedCharacter(gender: Gender | null): CharacterId | null {
  if (gender === "female") return "dante";
  if (gender === "male") return "luna";
  return null;
}

export function progressOf(step: OnboardingStep): { current: number; total: number } {
  const order: OnboardingStep[] = [
    "welcome",
    "age",
    "gender",
    "character",
    "name",
    "birth",
    "consent",
  ];
  const index = order.indexOf(step);
  return { current: index === -1 ? 2 : index + 1, total: order.length };
}

export function goForward(step: OnboardingStep, draft: OnboardingDraft): OnboardingStep {
  if (step === "welcome") return "age";
  if (step === "age") return draft.adult ? "gender" : "blocked";
  if (step === "gender") return "character";
  if (step === "character") return "name";
  if (step === "name") return "birth";
  if (step === "birth") return "consent";
  return step;
}

export function goBack(step: OnboardingStep): OnboardingStep {
  if (step === "blocked" || step === "gender") return "age";
  if (step === "character") return "gender";
  if (step === "name") return "character";
  if (step === "birth") return "name";
  if (step === "consent") return "birth";
  return "welcome";
}

export function withCharacterDefault(draft: OnboardingDraft): OnboardingDraft {
  if (draft.character) return draft;
  return { ...draft, character: suggestedCharacter(draft.gender) };
}

export function stepReady(step: OnboardingStep, draft: OnboardingDraft): boolean {
  if (step === "age") return draft.adult !== null;
  if (step === "gender") return genders.includes(draft.gender as Gender);
  if (step === "character") return characterIds.includes(draft.character as CharacterId);
  if (step === "name") return draft.name.trim().length > 0;
  if (step === "birth") return isPlausibleBirthDate(draft.birthDate);
  return true;
}
