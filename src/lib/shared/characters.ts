import { z } from "zod";
import type { CharacterId } from "./profile";

export type { CharacterId };

export const avatarStates = [
  "idle",
  "listening",
  "thinking",
  "speaking",
  "shuffle",
  "smile",
  "surprise",
  "concern",
] as const;

export type AvatarState = (typeof avatarStates)[number];

// Эти состояния играют один цикл, потом возвращается базовое.
export const transientAvatarStates: readonly AvatarState[] = [
  "smile",
  "surprise",
  "concern",
];

export type CharacterConfig = {
  id: CharacterId;
  name: string;
  /** Обращения к пользователю по полу: ключ — gender профиля. */
  address: Record<"female" | "male" | "unspecified", string>;
  voiceId: string;
};

export const characters: Record<CharacterId, CharacterConfig> = {
  luna: {
    id: "luna",
    name: "Luna",
    address: { female: "querida", male: "querido", unspecified: "meu bem" },
    voiceId: "",
  },
  dante: {
    id: "dante",
    name: "Dante",
    address: { female: "querida", male: "querido", unspecified: "estrela" },
    voiceId: "",
  },
};

const clipSchema = z.object({
  mp4: z.string().optional(),
  webm: z.string().optional(),
  poster: z.string().optional(),
  duration: z.number().optional(),
});

export type AvatarClip = z.infer<typeof clipSchema>;

export const characterManifestSchema = z.record(
  z.string(),
  z.record(z.string(), z.array(clipSchema)),
);

export type CharacterManifest = z.infer<typeof characterManifestSchema>;

export function parseCharacterManifest(input: unknown): CharacterManifest | null {
  const result = characterManifestSchema.safeParse(input);
  return result.success ? result.data : null;
}

/** «listening» отдельной петли не имеет — играет idle. */
function manifestKey(state: AvatarState): string {
  return state === "listening" ? "idle" : state;
}

export function clipsFor(
  manifest: CharacterManifest,
  characterId: CharacterId,
  state: AvatarState,
): AvatarClip[] {
  const byState = manifest[characterId];
  if (!byState) return [];
  const clips = byState[manifestKey(state)] ?? [];
  return clips.filter((clip) => clip.webm || clip.mp4);
}

export function posterFor(
  manifest: CharacterManifest,
  characterId: CharacterId,
): string | null {
  return manifest[characterId]?.idle?.find((clip) => clip.poster)?.poster ?? null;
}

export function assetUrl(base: string, path: string): string {
  if (path.startsWith("http")) return path;
  return `${base.replace(/\/$/, "")}/${path.replace(/^\//, "")}`;
}
