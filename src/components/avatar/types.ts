import type { AvatarState, CharacterId, CharacterManifest } from "@/lib/shared";

export type AvatarRendererProps = {
  characterId: CharacterId;
  state: AvatarState;
  /** Постер idle, URL уже собран. */
  poster: string | null;
  /** Вызывается, когда временное состояние доиграло цикл. */
  onTransientEnd?: () => void;
};

export type LoopAvatarProps = AvatarRendererProps & {
  manifest: CharacterManifest;
  assetsBase: string;
  /** Рендерер сообщает, что видео не работает, и сцена переключается на StaticAvatar. */
  onFail: () => void;
  /** Начался следующий круг петли: сцена прикрывает стык дымом. */
  onSeam?: () => void;
};
