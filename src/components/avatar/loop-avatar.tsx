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

const FADE_MS = 650;
// За столько секунд до конца клипа следующий круг петли стартует во втором <video>:
// стык прячется в кроссфейде, а не виден как скачок кадра.
const SEAM_S = 0.75;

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
  onSeam,
  onFail,
}: LoopAvatarProps) {
  const videos = useRef<(HTMLVideoElement | null)[]>([null, null]);
  // Новый клип проявляется поверх старого; старый остаётся непрозрачным под ним до конца
  // перехода, иначе посередине кроссфейда кадр «проседает» по яркости.
  const [layers, setLayers] = useState<{ top: 0 | 1; under: 0 | 1 | null }>({
    top: 0,
    under: null,
  });
  const activeRef = useRef<0 | 1>(0);
  const variants = useRef(new Map<string, number>());
  const callbacks = useRef({ onTransientEnd, onSeam, onFail });

  useEffect(() => {
    callbacks.current = { onTransientEnd, onSeam, onFail };
  });

  useEffect(() => {
    let clips = clipsFor(manifest, characterId, state);
    if (clips.length === 0) clips = clipsFor(manifest, characterId, "idle");
    if (clips.length === 0) {
      callbacks.current.onFail();
      return;
    }

    const transient = transientAvatarStates.includes(state);
    const key = `${characterId}:${state}`;
    let cancelled = false;
    const cleanups: (() => void)[] = [];

    // Варианты одного состояния (speaking_1, speaking_2) чередуются на каждом круге.
    const nextClip = () => {
      const index = (variants.current.get(key) ?? -1) + 1;
      variants.current.set(key, index);
      return clips[index % clips.length];
    };

    const play = (clip: AvatarClip) => {
      if (cancelled) return;
      const slot = (1 - activeRef.current) as 0 | 1;
      const video = videos.current[slot];
      if (!video) return;
      const src = pickSource(clip, assetsBase, video);
      if (!src) {
        callbacks.current.onFail();
        return;
      }

      let handedOff = false;
      let finished = false;
      let endTimer: number | undefined;

      const detach = () => {
        window.clearTimeout(endTimer);
        video.removeEventListener("timeupdate", onTimeUpdate);
        video.removeEventListener("canplay", onCanPlay);
        video.removeEventListener("playing", onPlaying);
        video.removeEventListener("ended", onEnded);
        video.removeEventListener("error", onError);
      };

      const handOff = () => {
        if (handedOff || cancelled) return;
        handedOff = true;
        detach();
        callbacks.current.onSeam?.();
        play(nextClip());
      };

      const finish = () => {
        if (finished || cancelled) return;
        finished = true;
        detach();
        callbacks.current.onTransientEnd?.();
      };

      // `ended` приходит не везде (бывает «stalled» на последнем кадре), поэтому
      // конец цикла ловим ещё и по времени и по таймеру от длительности клипа.
      function onTimeUpdate() {
        if (!video || !video.duration) return;
        const left = video.duration - video.currentTime;
        if (transient) {
          if (left <= 0.08) finish();
        } else if (left <= SEAM_S) {
          handOff();
        }
      }

      function onEnded() {
        if (transient) finish();
        else handOff();
      }

      function onPlaying() {
        if (cancelled || !video) return;
        if (transient && endTimer === undefined) {
          endTimer = window.setTimeout(finish, ((clip.duration ?? 5) + 0.6) * 1000);
        }
        const previousSlot = activeRef.current;
        const previous = videos.current[previousSlot];
        activeRef.current = slot;
        setLayers({ top: slot, under: previousSlot === slot ? null : previousSlot });
        window.setTimeout(() => {
          setLayers((current) =>
            current.top === slot ? { top: slot, under: null } : current,
          );
          if (previous && previous !== videos.current[activeRef.current])
            previous.pause();
          // Страховка: активное видео не должно стоять на паузе, пока вкладка видна.
          if (video.paused && !video.ended && !document.hidden) {
            void video.play().catch(() => undefined);
          }
        }, FADE_MS + 50);
      }

      function onCanPlay() {
        if (cancelled || !video) return;
        void video.play().catch(() => undefined);
      }

      function onError() {
        if (!cancelled) callbacks.current.onFail();
      }

      video.loop = false;
      video.addEventListener("playing", onPlaying, { once: true });
      video.addEventListener("ended", onEnded);
      video.addEventListener("timeupdate", onTimeUpdate);
      video.addEventListener("error", onError);
      cleanups.push(detach);

      if (video.dataset.src === src) {
        // Тот же клип уже загружен в этот слот: просто перематываем на начало.
        video.currentTime = 0;
        void video.play().catch(() => undefined);
      } else {
        video.addEventListener("canplay", onCanPlay, { once: true });
        video.dataset.src = src;
        video.src = src;
        video.load();
      }
    };

    play(nextClip());

    return () => {
      cancelled = true;
      for (const cleanup of cleanups) cleanup();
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
          className="absolute inset-0 h-full w-full object-cover transition-opacity ease-in-out"
          style={{
            opacity: layers.top === slot || layers.under === slot ? 1 : 0,
            zIndex: layers.top === slot ? 2 : 1,
            transitionDuration: layers.top === slot ? `${FADE_MS}ms` : "0ms",
          }}
        />
      ))}
    </div>
  );
}
