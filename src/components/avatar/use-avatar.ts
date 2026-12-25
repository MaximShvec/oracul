import { create } from "zustand";
import {
  characterIdSchema,
  transientAvatarStates,
  type AvatarState,
  type CharacterId,
} from "@/lib/shared";

type AvatarStore = {
  characterId: CharacterId;
  /** Персонаж из профиля уже подставлен; до этого экраны приложения не показываем. */
  seeded: boolean;
  /** Базовое состояние, в которое возвращаемся после временных (smile, surprise, concern). */
  state: AvatarState;
  /** Временная эмоция поверх базового состояния; null — нет. */
  emotion: AvatarState | null;
  setCharacter: (characterId: CharacterId) => void;
  /** Подставляет персонажа из профиля один раз; дальше его меняет только пользователь. */
  seedCharacter: (saved: string | null | undefined) => void;
  /** Новый профиль (первый вход, удалённый аккаунт): после онбординга персонаж подставится заново. */
  unseedCharacter: () => void;
  setState: (state: AvatarState) => void;
  /** Временное состояние играет один цикл; окончание сообщает рендерер. */
  setEmotion: (emotion: AvatarState | null) => void;
  finishEmotion: () => void;
};

export const useAvatar = create<AvatarStore>((set) => ({
  characterId: "luna",
  seeded: false,
  state: "idle",
  emotion: null,
  setCharacter: (characterId) => set({ characterId, state: "idle", emotion: null }),
  seedCharacter: (saved) =>
    set((current) => {
      if (current.seeded) return current;
      const parsed = characterIdSchema.safeParse(saved);
      return parsed.success
        ? { seeded: true, characterId: parsed.data }
        : { seeded: true };
    }),
  unseedCharacter: () => set({ seeded: false, characterId: "luna" }),
  setState: (state) =>
    set(
      transientAvatarStates.includes(state)
        ? { emotion: state }
        : { state, emotion: null },
    ),
  setEmotion: (emotion) =>
    set({ emotion: emotion && transientAvatarStates.includes(emotion) ? emotion : null }),
  finishEmotion: () => set({ emotion: null }),
}));

/** Состояние, которое должен показать рендерер сейчас. */
export function visibleState(
  state: AvatarState,
  emotion: AvatarState | null,
): AvatarState {
  return emotion ?? state;
}
