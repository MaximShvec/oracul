"use client";

import { useEffect, useRef, useState } from "react";
import {
  assetUrl,
  characters,
  clipsFor,
  transientAvatarStates,
  type AvatarClip,
} from "@/lib/shared";
import type { LoopAvatarProps } from "./types";

const FADE_MS = 250;

function pickSource(
  clip: AvatarClip,
  base: string,
  probe: HTMLVideoElement,
): string | null {
  const webm =
    clip.webm && probe.canPlayType('video/webm; codecs="vp9"') ? clip.webm : null;
  const path = webm ?? clip.mp4 ?? clip.webm;
  return path ? assetUrl(base, path) : null;
}

export function LoopAvatar({
  characterId,
  state,
  poster,
  manifest,
  assetsBase,
  onTransientEnd,
  onFail,
}: LoopAvatarProps) {
  const videos = useRef<(HTMLVideoElement | null)[]>([null, null]);
  const [active, setActive] = useState<0 | 1>(0);
  const activeRef = useRef<0 | 1>(0);
  const variants = useRef(new Map<string, number>());
  const callbacks = useRef({ onTransientEnd, onFail });

  useEffect(() => {
    callbacks.current = { onTransientEnd, onFail };
  });

  useEffect(() => {
    const next = (1 - activeRef.current) as 0 | 1;
    const video = videos.current[next];
    if (!video) return;

    let clips = clipsFor(manifest, characterId, state);
    if (clips.length === 0) clips = clipsFor(manifest, characterId, "idle");
    if (clips.length === 0) {
      callbacks.current.onFail();
      return;
    }

    // Варианты одного состояния (speaking_1, speaking_2) чередуются.
    const key = `${characterId}:${state}`;
    const index = (variants.current.get(key) ?? -1) + 1;
    variants.current.set(key, index);
    const clip = clips[index % clips.length];
    const src = pickSource(clip, assetsBase, video);
    if (!src) {
      callbacks.current.onFail();
      return;
    }

    const transient = transientAvatarStates.includes(state);
    let cancelled = false;

    let finished = false;
    let endTimer: number | undefined;
    const finish = () => {
      if (cancelled || finished || !transient) return;
      finished = true;
      callbacks.current.onTransientEnd?.();
    };
    // `ended` приходит не везде (бывает «stalled» на последнем кадре), поэтому
    // конец цикла ловим ещё и по времени и по таймеру от длительности клипа.
    const onTimeUpdate = () => {
      if (video.duration && video.currentTime >= video.duration - 0.08) finish();
    };

    const onPlaying = () => {
      if (cancelled) return;
      if (transient && endTimer === undefined) {
        endTimer = window.setTimeout(finish, ((clip.duration ?? 5) + 0.6) * 1000);
      }
      const previous = videos.current[activeRef.current];
      activeRef.current = next;
      setActive(next);
      window.setTimeout(() => {
        if (cancelled) return;
        if (previous && previous !== videos.current[activeRef.current]) previous.pause();
        // Страховка: активное видео не должно стоять на паузе, пока вкладка видна.
        if (video.paused && !video.ended && !document.hidden) {
          void video.play().catch(() => undefined);
        }
      }, FADE_MS + 50);
    };
    const onEnded = finish;
    const onError = () => {
      if (!cancelled) callbacks.current.onFail();
    };
    const onCanPlay = () => {
      if (cancelled) return;
      void video.play().catch(() => undefined);
    };

    video.loop = !transient;
    video.addEventListener("canplay", onCanPlay, { once: true });
    video.addEventListener("playing", onPlaying, { once: true });
    video.addEventListener("ended", onEnded);
    video.addEventListener("timeupdate", onTimeUpdate);
    video.addEventListener("error", onError);
    video.src = src;
    video.load();

    return () => {
      cancelled = true;
      window.clearTimeout(endTimer);
      video.removeEventListener("timeupdate", onTimeUpdate);
      video.removeEventListener("canplay", onCanPlay);
      video.removeEventListener("playing", onPlaying);
      video.removeEventListener("ended", onEnded);
      video.removeEventListener("error", onError);
    };
  }, [characterId, state, manifest, assetsBase]);

  // Пауза на скрытой вкладке.
  useEffect(() => {
    const onVisibility = () => {
      const video = videos.current[activeRef.current];
      if (!video) return;
      if (document.hidden) video.pause();
      else void video.play().catch(() => undefined);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  // Прогрев кэша петель текущего персонажа (файлы immutable, браузер сохранит).
  useEffect(() => {
    const probe = document.createElement("video");
    const controller = new AbortController();
    const urls = [
      "idle",
      "thinking",
      "speaking",
      "smile",
      "surprise",
      "concern",
      "shuffle",
    ]
      .flatMap((s) => clipsFor(manifest, characterId, s as never).slice(0, 1))
      .map((clip) => pickSource(clip, assetsBase, probe))
      .filter((url): url is string => Boolean(url));
    const timer = window.setTimeout(async () => {
      for (const url of urls) {
        if (controller.signal.aborted) return;
        await fetch(url, { signal: controller.signal })
          .then((response) => response.arrayBuffer())
          .catch(() => undefined);
      }
    }, 1500);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [characterId, manifest, assetsBase]);

  const label = characters[characterId].name;
  return (
    <div className="relative h-full w-full bg-velvet" role="img" aria-label={label}>
      {poster ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={poster}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : null}
      {[0, 1].map((slot) => (
        <video
          key={slot}
          ref={(element) => {
            videos.current[slot] = element;
          }}
          muted
          playsInline
          preload="auto"
          aria-hidden
          className="absolute inset-0 h-full w-full object-cover transition-opacity"
          style={{ opacity: active === slot ? 1 : 0, transitionDuration: `${FADE_MS}ms` }}
        />
      ))}
    </div>
  );
}
