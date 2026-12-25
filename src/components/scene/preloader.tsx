"use client";

import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { Astrolabe } from "./astrolabe";

// Звёзды вокруг астролябии: % экрана и сдвиг фазы.
const stars = [
  [14, 18, 0],
  [82, 14, 1.6],
  [24, 78, 2.9],
  [73, 82, 0.8],
  [90, 52, 3.7],
  [8, 47, 2.1],
  [55, 9, 4.2],
] as const;

/** Луна в золотой астролябии на весь экран: вход в приложение. */
export function Preloader({
  brand,
  text,
  leaving = false,
  className = "",
}: {
  brand: string;
  text: string;
  leaving?: boolean;
  className?: string;
}) {
  const root = useRef<HTMLDivElement>(null);

  // Общая точка отсчёта: при переходе с главной экран сменяется другим таким же без скачка.
  useLayoutEffect(() => {
    for (const animation of root.current?.getAnimations?.({ subtree: true }) ?? []) {
      if (animation.effect?.getTiming().iterations === Infinity) animation.startTime = 0;
    }
  }, []);

  return (
    <div
      ref={root}
      role="status"
      data-leaving={leaving}
      className={`preloader ${className}`}
    >
      {stars.map(([x, y, delay]) => (
        <span
          key={`${x}-${y}`}
          aria-hidden
          className="scene-twinkle"
          style={
            { left: `${x}%`, top: `${y}%`, animationDelay: `-${delay}s` } as CSSProperties
          }
        />
      ))}
      <div aria-hidden className="preloader-dial">
        <Astrolabe className="absolute inset-0 h-full w-full [stroke-width:1.6]" />
        <span className="preloader-halo" />
        <span className="preloader-moon" />
      </div>
      <p className="text-gilded mt-8 pl-[0.3em] font-display text-2xl tracking-[0.3em] uppercase">
        {brand}
      </p>
      <p className="mt-2 px-6 text-center font-serif text-lg text-parchment/75 italic">
        {text}
      </p>
    </div>
  );
}
