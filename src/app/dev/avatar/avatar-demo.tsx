"use client";

import { AvatarStage, useAvatar, type AvatarRendererKind } from "@/components/avatar";
import { avatarStates, characterIds } from "@/lib/shared";
import { useState } from "react";

// Служебная страница разработчика: строки не локализуем.
export function AvatarDemo() {
  const { characterId, state, emotion, setCharacter, setState } = useAvatar();
  const [renderer, setRenderer] = useState<AvatarRendererKind>("loop");

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-3 p-4">
      <AvatarStage renderer={renderer} className="aspect-[9/16] w-full rounded-card" />
      <p className="text-xs text-candle">
        {characterId} / {state}
        {emotion ? ` + ${emotion}` : ""}
      </p>
      <div className="flex flex-wrap gap-2">
        {characterIds.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={characterId === id}
            onClick={() => setCharacter(id)}
            className="min-h-11 rounded-full border border-gold/40 px-4 text-gold aria-pressed:bg-velvet"
          >
            {id}
          </button>
        ))}
        {(["loop", "static"] as const).map((kind) => (
          <button
            key={kind}
            type="button"
            aria-pressed={renderer === kind}
            onClick={() => setRenderer(kind)}
            className="min-h-11 rounded-full border border-accent/50 px-4 text-accent aria-pressed:bg-velvet"
          >
            {kind}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {avatarStates.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={state === s || emotion === s}
            onClick={() => setState(s)}
            className="min-h-11 rounded-full border border-gold/30 px-4 text-candle aria-pressed:bg-velvet"
          >
            {s}
          </button>
        ))}
      </div>
    </main>
  );
}
