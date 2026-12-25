import type { CSSProperties } from "react";

// Мерцающие звёзды поверх нарисованных: % экрана и сдвиг фазы.
const twinkles = [
  [7, 14, 0],
  [18, 38, 1.4],
  [27, 9, 3.1],
  [36, 27, 2.2],
  [44, 12, 0.7],
  [57, 33, 3.6],
  [63, 8, 1.9],
  [71, 22, 0.3],
  [83, 11, 2.7],
  [91, 36, 1.1],
  [95, 17, 3.9],
  [12, 58, 2.5],
  [88, 60, 0.9],
] as const;

/** Ночное небо для страниц сайта. Закреплено за окном: не режется при любой длине страницы. */
export function SkyBackdrop() {
  return (
    <div
      aria-hidden
      className="scene-sky pointer-events-none fixed inset-0 -z-10 hidden overflow-hidden md:block"
    >
      {twinkles.map(([x, y, delay]) => (
        <span
          key={`${x}-${y}`}
          className="scene-twinkle"
          style={
            { left: `${x}%`, top: `${y}%`, animationDelay: `-${delay}s` } as CSSProperties
          }
        />
      ))}
      <span className="scene-comet" />
    </div>
  );
}
