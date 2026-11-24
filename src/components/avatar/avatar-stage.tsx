"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import {
  assetUrl,
  parseCharacterManifest,
  posterFor,
  type CharacterManifest,
} from "@/lib/shared";
import { LoopAvatar } from "./loop-avatar";
import { StaticAvatar } from "./static-avatar";
import { useAvatar, visibleState } from "./use-avatar";

// 'realtime' добавится сюда без изменений чата.
export type AvatarRendererKind = "static" | "loop";

type NetworkInformation = { saveData?: boolean };

const noopSubscribe = () => () => undefined;

function saveDataEnabled(): boolean {
  const connection = (navigator as Navigator & { connection?: NetworkInformation })
    .connection;
  return connection?.saveData === true;
}

export function AvatarStage({
  renderer = "loop",
  className = "",
}: {
  renderer?: AvatarRendererKind;
  className?: string;
}) {
  const characterId = useAvatar((s) => s.characterId);
  const baseState = useAvatar((s) => s.state);
  const emotion = useAvatar((s) => s.emotion);
  const finishEmotion = useAvatar((s) => s.finishEmotion);

  const assetsBase = process.env.NEXT_PUBLIC_ASSETS_URL ?? "";
  const [manifest, setManifest] = useState<CharacterManifest | null>(null);
  // Ошибка привязана к персонажу: смена персонажа даёт видео новый шанс.
  const [failedFor, setFailedFor] = useState<string | null>(null);
  const failed = failedFor === characterId;
  const saveData = useSyncExternalStore(noopSubscribe, saveDataEnabled, () => false);

  useEffect(() => {
    if (!assetsBase) return;
    const controller = new AbortController();
    const manifestUrl =
      process.env.NODE_ENV === "development"
        ? "/dev-cdn/characters/manifest.json"
        : assetUrl(assetsBase, "characters/manifest.json");
    fetch(manifestUrl, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((json: unknown) => setManifest(parseCharacterManifest(json)))
      .catch(() => undefined);
    return () => controller.abort();
  }, [assetsBase]);

  // Без манифеста (сеть, CORS) показываем постер idle по известному пути, а не пустой фон.
  const poster = manifest
    ? posterFor(manifest, characterId)
    : `characters/${characterId}/v1/idle.jpg`;
  const posterUrl = poster && assetsBase ? assetUrl(assetsBase, poster) : null;
  const state = visibleState(baseState, emotion);
  const useLoop = renderer === "loop" && manifest && !failed && !saveData;

  return (
    <div className={`relative overflow-hidden bg-velvet ${className}`}>
      {useLoop ? (
        <LoopAvatar
          characterId={characterId}
          state={state}
          poster={posterUrl}
          manifest={manifest}
          assetsBase={assetsBase}
          onTransientEnd={finishEmotion}
          onFail={() => setFailedFor(characterId)}
        />
      ) : (
        <StaticAvatar characterId={characterId} state={state} poster={posterUrl} />
      )}
    </div>
  );
}
