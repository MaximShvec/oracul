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

type Comet = {
  x: number;
  y: number;
  angle: number;
  length: number;
  period: number;
  delay: number;
};

// Периоды не кратны друг другу, поэтому рисунок не повторяется.
const skyComets: Comet[] = [
  { x: 78, y: 10, angle: -24, length: 200, period: 17, delay: 3 },
  { x: 96, y: 46, angle: -31, length: 150, period: 23, delay: 6.5 },
  { x: 42, y: 6, angle: -20, length: 240, period: 27, delay: 11 },
  { x: 60, y: 58, angle: -27, length: 130, period: 19, delay: 15 },
  { x: 30, y: 52, angle: -35, length: 170, period: 31, delay: 20 },
];

/** Для первого экрана главной: там небо закрыто комнатой, звёзды летят поверх неё. */
export const heroComets: Comet[] = [
  { x: 64, y: 4, angle: -26, length: 210, period: 13, delay: 2 },
  { x: 44, y: 9, angle: -21, length: 160, period: 19, delay: 8 },
];

export function Comets({ items }: { items: Comet[] }) {
  return items.map(({ x, y, angle, length, period, delay }) => (
    <span
      key={`${x}-${y}`}
      className="scene-comet"
      style={
        {
          left: `${x}%`,
          top: `${y}%`,
          width: `${length}px`,
          "--angle": `${angle}deg`,
          animationDuration: `${period}s`,
          animationDelay: `${delay}s`,
        } as CSSProperties
      }
    />
  ));
}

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
      <Comets items={skyComets} />
    </div>
  );
}
