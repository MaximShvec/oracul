import { create } from "zustand";
import { transientAvatarStates, type AvatarState, type CharacterId } from "@/lib/shared";

type AvatarStore = {
  characterId: CharacterId;
  /** Базовое состояние, в которое возвращаемся после временных (smile, surprise, concern). */
  state: AvatarState;
  /** Временная эмоция поверх базового состояния; null — нет. */
  emotion: AvatarState | null;
  setCharacter: (characterId: CharacterId) => void;
  setState: (state: AvatarState) => void;
  /** Временное состояние играет один цикл; окончание сообщает рендерер. */
  setEmotion: (emotion: AvatarState | null) => void;
  finishEmotion: () => void;
};

export const useAvatar = create<AvatarStore>((set) => ({
  characterId: "luna",
  state: "idle",
  emotion: null,
  setCharacter: (characterId) => set({ characterId, state: "idle", emotion: null }),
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
