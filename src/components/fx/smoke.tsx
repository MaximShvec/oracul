import type { CSSProperties } from "react";

export const smokeTextures = [
  "/fx/smoke-1.webp",
  "/fx/smoke-2.webp",
  "/fx/smoke-3.webp",
  "/fx/smoke-warm.webp",
] as const;

type Puff = {
  /** Центр клуба, % ширины и высоты контейнера. */
  x: number;
  y: number;
  /** Размер, % ширины контейнера. */
  size: number;
  texture: 0 | 1 | 2 | 3;
  opacity: number;
  /** Смещение относительно собственного размера: откуда приходит и куда уходит клуб. */
  fx: string;
  fy?: string;
  r0: number;
  r1: number;
  r2?: number;
  delay: number;
  duration?: number;
};

const veilPuffs: Puff[] = [
  {
    x: 12,
    y: 8,
    size: 125,
    texture: 0,
    opacity: 0.95,
    fx: "-30%",
    fy: "-20%",
    r0: -25,
    r1: 0,
    r2: 25,
    delay: 0,
  },
  {
    x: 88,
    y: 18,
    size: 135,
    texture: 1,
    opacity: 0.9,
    fx: "30%",
    fy: "-10%",
    r0: 20,
    r1: 5,
    r2: -20,
    delay: 60,
  },
  {
    x: 38,
    y: 32,
    size: 145,
    texture: 2,
    opacity: 0.85,
    fx: "-25%",
    fy: "5%",
    r0: -15,
    r1: 10,
    r2: 35,
    delay: 105,
  },
  {
    x: 82,
    y: 45,
    size: 120,
    texture: 3,
    opacity: 0.55,
    fx: "35%",
    fy: "0%",
    r0: 30,
    r1: 10,
    r2: -10,
    delay: 45,
  },
  {
    x: 18,
    y: 56,
    size: 140,
    texture: 1,
    opacity: 0.9,
    fx: "-35%",
    fy: "10%",
    r0: -30,
    r1: -5,
    r2: 15,
    delay: 135,
  },
  {
    x: 50,
    y: 50,
    size: 170,
    texture: 0,
    opacity: 0.7,
    fx: "0%",
    fy: "15%",
    r0: 0,
    r1: 12,
    r2: 40,
    delay: 180,
  },
  {
    x: 68,
    y: 70,
    size: 145,
    texture: 2,
    opacity: 0.9,
    fx: "30%",
    fy: "20%",
    r0: 15,
    r1: -10,
    r2: -35,
    delay: 90,
  },
  {
    x: 24,
    y: 84,
    size: 135,
    texture: 0,
    opacity: 0.95,
    fx: "-30%",
    fy: "25%",
    r0: -20,
    r1: 5,
    r2: 25,
    delay: 30,
  },
  {
    x: 84,
    y: 94,
    size: 130,
    texture: 1,
    opacity: 0.9,
    fx: "30%",
    fy: "25%",
    r0: 25,
    r1: 0,
    r2: -15,
    delay: 75,
  },
];

const wispPuffs: Puff[] = [
  {
    x: 50,
    y: 34,
    size: 115,
    texture: 1,
    opacity: 0.5,
    fx: "-38%",
    r0: -10,
    r1: 14,
    delay: 0,
  },
  {
    x: 50,
    y: 60,
    size: 140,
    texture: 0,
    opacity: 0.7,
    fx: "42%",
    r0: 12,
    r1: -18,
    delay: 135,
  },
  {
    x: 50,
    y: 84,
    size: 150,
    texture: 2,
    opacity: 0.75,
    fx: "-32%",
    r0: -6,
    r1: 20,
    delay: 60,
  },
];

const ambientPuffs: Puff[] = [
  {
    x: 28,
    y: 90,
    size: 115,
    texture: 0,
    opacity: 0.38,
    fx: "-12%",
    r0: -6,
    r1: 9,
    delay: 0,
    duration: 19500,
  },
  {
    x: 76,
    y: 82,
    size: 125,
    texture: 2,
    opacity: 0.3,
    fx: "10%",
    r0: 8,
    r1: -7,
    delay: -5000,
    duration: 25500,
  },
  {
    x: 50,
    y: 16,
    size: 150,
    texture: 1,
    opacity: 0.12,
    fx: "8%",
    r0: -4,
    r1: 6,
    delay: -9000,
    duration: 31500,
  },
];

const edgePuffs: Puff[] = [
  {
    x: 12,
    y: 55,
    size: 70,
    texture: 1,
    opacity: 0.5,
    fx: "-10%",
    r0: -8,
    r1: 6,
    delay: -2000,
    duration: 16500,
  },
  {
    x: 50,
    y: 60,
    size: 80,
    texture: 0,
    opacity: 0.4,
    fx: "12%",
    r0: 6,
    r1: -8,
    delay: -6000,
    duration: 21000,
  },
  {
    x: 88,
    y: 55,
    size: 70,
    texture: 2,
    opacity: 0.5,
    fx: "-8%",
    r0: -5,
    r1: 9,
    delay: -4000,
    duration: 18000,
  },
];

function puffStyle(puff: Puff): CSSProperties {
  return {
    left: `${puff.x}%`,
    top: `${puff.y}%`,
    width: `${puff.size}%`,
    backgroundImage: `url(${smokeTextures[puff.texture]})`,
    "--o": puff.opacity,
    "--fx": puff.fx,
    "--fy": puff.fy ?? "0%",
    "--r0": `${puff.r0}deg`,
    "--r1": `${puff.r1}deg`,
    "--r2": `${puff.r2 ?? puff.r1}deg`,
    "--d": `${puff.delay}ms`,
    "--t": `${puff.duration ?? 2600}ms`,
  } as CSSProperties;
}

function Puffs({ puffs }: { puffs: Puff[] }) {
  return puffs.map((puff, index) => (
    <span key={index} aria-hidden className="smoke-puff" style={puffStyle(puff)} />
  ));
}

export type VeilPhase = "idle" | "cover" | "reveal";

/** Дымная завеса на всю колонку приложения: закрывает экран, пока меняется содержимое. */
export function SmokeVeil({ phase }: { phase: VeilPhase }) {
  if (phase === "idle") return null;
  return (
    <div
      aria-hidden
      data-phase={phase}
      className={`veil fixed inset-y-0 left-1/2 z-[65] w-full -translate-x-1/2 overflow-hidden md:w-[1200px] ${
        phase === "cover" ? "pointer-events-auto" : "pointer-events-none"
      }`}
    >
      <div
        className="veil-dark absolute inset-0"
        style={{
          background:
            "radial-gradient(110% 75% at 50% 48%, rgba(30,14,48,0.97), #07050f 70%)",
        }}
      />
      <Puffs puffs={veilPuffs} />
      <div
        className="veil-glow pointer-events-none absolute inset-0 mix-blend-screen"
        style={{
          background:
            "radial-gradient(38% 26% at 50% 52%, rgba(243,181,98,0.22), rgba(201,162,75,0.08) 45%, transparent 70%)",
        }}
      />
      <div
        className="veil-dark pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(120% 90% at 50% 50%, transparent 55%, rgba(0,0,0,0.65) 100%)",
        }}
      />
    </div>
  );
}

const warmWispPuffs = wispPuffs.map((puff) => ({ ...puff, texture: 3 as const }));

/** Клубы дыма, проплывающие поперёк сцены один раз. Перезапуск — сменой key. */
export function SmokeWisp({ warm = false }: { warm?: boolean }) {
  return (
    <div
      aria-hidden
      className="wisp pointer-events-none absolute inset-0 overflow-hidden"
    >
      <Puffs puffs={warm ? warmWispPuffs : wispPuffs} />
    </div>
  );
}

/** Дымная кромка: прячет верхний край выезжающей панели. */
export function SmokeEdge({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`ambient pointer-events-none absolute ${className}`}>
      <Puffs puffs={edgePuffs} />
    </div>
  );
}

/** Постоянная медленная дымка у стола и над головой персонажа. */
export function SmokeAmbient() {
  return (
    <div
      aria-hidden
      className="ambient pointer-events-none absolute inset-0 overflow-hidden"
    >
      <Puffs puffs={ambientPuffs} />
    </div>
  );
}
