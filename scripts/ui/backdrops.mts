import { mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import sharp from "sharp";

// Фоны для широких экранов: комната под каждого персонажа, продолжение кадра
// персонажа в стороны и ночное небо для страниц сайта.
// Запуск: pnpm ui:backdrops. Нужны локальные assets-src/ui/*.png и assets-out/characters.
// Результат лежит в public/scenes/ и коммитится.
const ROOT = resolve(import.meta.dirname, "../..");
const OUT = join(ROOT, "public/scenes");
mkdirSync(OUT, { recursive: true });

type Rgb = readonly [number, number, number];
type Raw = { data: Buffer; width: number; height: number };

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function rng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Дробный шум 0..1 на решётке случайных значений. */
function makeFbm(seed: number) {
  const random = rng(seed);
  const grid = Float32Array.from({ length: 65536 }, random);
  const at = (x: number, y: number) => grid[((y & 255) << 8) | (x & 255)];
  const value = (x: number, y: number) => {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const sx = smooth(0, 1, x - x0);
    const sy = smooth(0, 1, y - y0);
    return mix(
      mix(at(x0, y0), at(x0 + 1, y0), sx),
      mix(at(x0, y0 + 1), at(x0 + 1, y0 + 1), sx),
      sy,
    );
  };
  return (x: number, y: number, octaves = 6) => {
    let sum = 0;
    let amp = 0.5;
    let total = 0;
    for (let o = 0; o < octaves; o += 1) {
      sum += amp * value(x + o * 17.3, y + o * 9.1);
      total += amp;
      x *= 2.02;
      y *= 2.02;
      amp *= 0.5;
    }
    return sum / total;
  };
}

async function raw(image: sharp.Sharp): Promise<Raw> {
  const { data, info } = await image
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

// ---------- Комната ----------

const grades: Record<"luna" | "dante", { shadow: Rgb; gain: Rgb }> = {
  // Луна: холодный синий дым, вино в бархате.
  luna: { shadow: [0, 9, 13], gain: [0.72, 0.92, 0.92] },
  // Данте: сланцевая библиотека, тёплое дерево.
  dante: { shadow: [10, 8, 9], gain: [0.98, 0.84, 0.66] },
};

async function room(id: "luna" | "dante") {
  const source = await raw(sharp(join(ROOT, "assets-src/ui/bg-desktop.png")));
  const { width, height, data } = source;
  const { shadow, gain } = grades[id];
  const random = rng(7);
  for (let y = 0; y < height; y += 1) {
    const floor = 1 - 0.45 * smooth(0.72, 1, y / height);
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 3;
      const luma = (data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11) / 255;
      const dark = 1 - smooth(0.05, 0.45, luma);
      const noise = random() - 0.5;
      for (let c = 0; c < 3; c += 1) {
        const graded = data[i + c] * mix(1, gain[c], dark) + shadow[c] * dark * 0.6;
        data[i + c] = clamp(graded * floor + noise * 1.5, 0, 255);
      }
    }
  }
  await sharp(data, { raw: { width, height, channels: 3 } })
    .webp({ quality: 80 })
    .toFile(join(OUT, `room-${id}.webp`));
}

// ---------- Продолжение кадра персонажа ----------

const FRAME = { width: 720, height: 1280 };
const WING = 560;

const wings = {
  luna: { stretch: 3.6, fadeFrom: 0.36, fadeTo: 0.66 },
  dante: { stretch: 2.6, fadeFrom: 0.42, fadeTo: 0.7 },
} as const;

// Отражённые свечи выдали бы склейку, поэтому свет за краем кадра приглушаем.
const HIGHLIGHT = 58;
const DARK: Rgb = [7, 6, 15];

/** Края кадра уходят в стороны: сначала почти резко, дальше размываются и тонут в темноте. */
async function wing(id: "luna" | "dante") {
  const { stretch, fadeFrom, fadeTo } = wings[id];
  const frame = await raw(
    sharp(join(ROOT, `assets-out/characters/${id}/v1/idle.jpg`)).resize(
      FRAME.width,
      FRAME.height,
    ),
  );
  const width = FRAME.width + WING * 2;
  const { height } = FRAME;
  const wide = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const fx = x - WING;
      let sx = fx;
      if (fx < 0) sx = Math.round(-fx / (1 + (stretch - 1) * smooth(0, 160, -fx)));
      if (fx >= FRAME.width) {
        const d = fx - FRAME.width + 1;
        sx = FRAME.width - 1 - Math.round(d / (1 + (stretch - 1) * smooth(0, 160, d)));
      }
      const from = (y * FRAME.width + sx) * 3;
      const peak = Math.max(frame.data[from], frame.data[from + 1], frame.data[from + 2]);
      const outside = fx < 0 || fx >= FRAME.width;
      const keep = outside && peak > HIGHLIGHT ? HIGHLIGHT / peak : 1;
      for (let c = 0; c < 3; c += 1) {
        wide[(y * width + x) * 3 + c] = frame.data[from + c] * keep;
      }
    }
  }
  const input = { raw: { width, height, channels: 3 as const } };
  const levels = await Promise.all(
    [5, 16, 42].map((sigma) => sharp(wide, input).blur(sigma).raw().toBuffer()),
  );
  const stack = [wide, ...levels];
  const out = Buffer.alloc(width * height * 4);
  const random = rng(11);
  for (let y = 0; y < height; y += 1) {
    const vertical = 1 - smooth(fadeFrom, fadeTo, y / height);
    for (let x = 0; x < width; x += 1) {
      const distance = Math.max(WING - x, x - (WING + FRAME.width - 1), 0);
      const blur = clamp(distance / 55, 0, 2.999);
      const level = Math.floor(blur);
      const t = blur - level;
      const from = (y * width + x) * 3;
      const to = (y * width + x) * 4;
      const noise = random() - 0.5;
      // Ниже плеч за краем кадра только темнота, поэтому и сам край гаснет заранее.
      const inner = Math.min(x - WING, WING + FRAME.width - 1 - x);
      const lit = Math.max(vertical, smooth(0, 110, inner));
      for (let c = 0; c < 3; c += 1) {
        const color = mix(stack[level][from + c], stack[level + 1][from + c], t);
        out[to + c] = clamp(mix(DARK[c], color, lit) + noise * 1.5, 0, 255);
      }
      out[to + 3] = 255 * (1 - smooth(0, WING, distance));
    }
  }
  await sharp(out, { raw: { width, height, channels: 4 } })
    .webp({ quality: 80, alphaQuality: 90 })
    .toFile(join(OUT, `wing-${id}.webp`));
}

// ---------- Небо ----------

const SKY = { width: 2560, height: 1440 };

type Constellation = {
  x: number;
  y: number;
  scale: number;
  turn: number;
  stars: readonly (readonly [number, number, number])[];
  lines: readonly (readonly [number, number])[];
};

// Настоящие рисунки созвездий: x, y, яркость.
const constellations: Constellation[] = [
  {
    // Скорпион
    x: 330,
    y: 560,
    scale: 400,
    turn: 0,
    stars: [
      [0.62, 0, 0.7],
      [0.7, 0.12, 0.8],
      [0.69, 0.25, 0.6],
      [0.5, 0.2, 0.6],
      [0.44, 0.25, 1],
      [0.39, 0.32, 0.6],
      [0.31, 0.53, 0.7],
      [0.29, 0.66, 0.5],
      [0.27, 0.8, 0.5],
      [0.14, 0.84, 0.6],
      [0.02, 0.76, 0.7],
      [0.07, 0.68, 0.5],
      [0.1, 0.62, 0.9],
    ],
    lines: [
      [0, 1],
      [1, 2],
      [1, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 7],
      [7, 8],
      [8, 9],
      [9, 10],
      [10, 11],
      [11, 12],
    ],
  },
  {
    // Лев
    x: 1960,
    y: 210,
    scale: 440,
    turn: 0.05,
    stars: [
      [0.98, 0.16, 0.5],
      [0.93, 0.05, 0.6],
      [0.78, 0.12, 0.7],
      [0.75, 0.27, 0.9],
      [0.83, 0.38, 0.6],
      [0.84, 0.56, 1],
      [0.27, 0.45, 0.7],
      [0.02, 0.56, 0.9],
      [0.25, 0.22, 0.8],
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 7],
      [7, 8],
      [8, 6],
      [8, 3],
    ],
  },
  {
    // Близнецы
    x: 1130,
    y: 70,
    scale: 300,
    turn: -0.2,
    stars: [
      [0.2, 0.02, 1],
      [0.05, 0.18, 1],
      [0.42, 0.2, 0.6],
      [0.68, 0.38, 0.7],
      [0.85, 0.42, 0.6],
      [0.27, 0.42, 0.6],
      [0.45, 0.58, 0.6],
      [0.7, 0.75, 0.9],
    ],
    lines: [
      [0, 1],
      [0, 2],
      [2, 3],
      [3, 4],
      [1, 5],
      [5, 6],
      [6, 7],
    ],
  },
];

function starsSvg(): string {
  const random = rng(2026);
  const parts: string[] = [];
  for (let i = 0; i < 2200; i += 1) {
    const x = random() * SKY.width;
    const y = random() ** 1.15 * SKY.height * 0.92;
    const size = 0.35 + random() ** 7 * 1.9;
    const warm = random() < 0.35;
    const alpha = (0.18 + random() * 0.6) * (1 - 0.8 * smooth(0.62, 0.9, y / SKY.height));
    parts.push(
      `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${size.toFixed(2)}" fill="${
        warm ? "#f6dba6" : "#dfe4ff"
      }" opacity="${alpha.toFixed(2)}"/>`,
    );
    if (size > 1.35) {
      parts.push(
        `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(size * 7).toFixed(1)}" fill="url(#${
          warm ? "warm" : "cold"
        })" opacity="${(alpha * 0.6).toFixed(2)}"/>`,
      );
    }
  }
  for (const figure of constellations) {
    const cos = Math.cos(figure.turn);
    const sin = Math.sin(figure.turn);
    const place = ([x, y]: readonly [number, number, number]) => [
      figure.x + (x * cos - y * sin) * figure.scale,
      figure.y + (x * sin + y * cos) * figure.scale,
    ];
    for (const [a, b] of figure.lines) {
      const [x1, y1] = place(figure.stars[a]);
      const [x2, y2] = place(figure.stars[b]);
      const length = Math.hypot(x2 - x1, y2 - y1);
      const gap = 9 / length;
      parts.push(
        `<line x1="${mix(x1, x2, gap)}" y1="${mix(y1, y2, gap)}" x2="${mix(x2, x1, gap)}" y2="${mix(
          y2,
          y1,
          gap,
        )}" stroke="#d9b664" stroke-width="1" opacity="0.38"/>`,
      );
    }
    for (const star of figure.stars) {
      const [x, y] = place(star);
      parts.push(
        `<circle cx="${x}" cy="${y}" r="${14 * star[2]}" fill="url(#warm)" opacity="0.75"/>`,
        `<circle cx="${x}" cy="${y}" r="${1.2 + star[2] * 1.5}" fill="#fbe9bd"/>`,
      );
    }
  }
  const glow = (id: string, color: string) =>
    `<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity=".7"/><stop offset=".3" stop-color="${color}" stop-opacity=".18"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SKY.width}" height="${
    SKY.height
  }"><defs>${glow("warm", "#f3b562")}${glow("cold", "#b9c4ff")}</defs>${parts.join("")}</svg>`;
}

async function sky() {
  const { width, height } = SKY;
  const fbm = makeFbm(41);
  const random = rng(5);
  // Низ заставки: полоса тумана и облаков, растянутая на всю ширину.
  const cloudsTop = Math.round(height * 0.6);
  const clouds = await raw(
    sharp(join(ROOT, "assets-src/ui/bg-splash.png"))
      .extract({ left: 0, top: 1390, width: 1152, height: 600 })
      .resize(width, height - cloudsTop, { fit: "fill", kernel: "cubic" })
      .blur(2),
  );
  const data = Buffer.alloc(width * height * 3);
  const add = (base: number[], color: Rgb, amount: number) => {
    for (let c = 0; c < 3; c += 1) base[c] += color[c] * amount;
  };
  for (let y = 0; y < height; y += 1) {
    const v = y / height;
    for (let x = 0; x < width; x += 1) {
      const u = x / width;
      const pixel = [mix(11, 17, v), mix(9, 15, v), mix(27, 43, v)];
      const wx = fbm(u * 4 + 3, v * 2.4 + 8, 4) - 0.5;
      const wy = fbm(u * 4 + 11, v * 2.4 + 2, 4) - 0.5;
      const cloud = fbm(u * 5 + wx * 2.2, v * 3 + wy * 2.2, 7);
      const dust = fbm(u * 7 + wy * 3 + 30, v * 5 + wx * 3 + 30, 6);
      // Млечный Путь: диагональ слева снизу направо вверх.
      const band = v - (0.72 - 0.62 * u) + wx * 0.35;
      const core = Math.exp(-((band / 0.2) ** 2));
      const halo = Math.exp(-((band / 0.42) ** 2));
      const lane = smooth(0.48, 0.68, dust) * core;
      const density = smooth(0.32, 0.78, cloud);
      add(pixel, [58, 30, 96], halo * density * 0.6);
      add(pixel, [104, 62, 118], core * density ** 2 * 0.42);
      add(pixel, [88, 30, 52], halo * smooth(0.5, 0.8, dust) * (1 - u) * 0.5);
      add(pixel, [18, 62, 78], halo * smooth(0.45, 0.8, cloud) * u * 0.6);
      const shade = 1 - lane * 0.5;
      const i = (y * width + x) * 3;
      const noise = (random() - 0.5) * 2;
      const fog = smooth(0, 0.4, (y - cloudsTop) / (height - cloudsTop));
      const from = Math.max(0, y - cloudsTop) * width * 3 + x * 3;
      for (let c = 0; c < 3; c += 1) {
        const tint = [0.5, 0.42, 0.52][c];
        const value = mix(pixel[c] * shade, clouds.data[from + c] * tint, fog);
        data[i + c] = clamp(value + noise, 0, 255);
      }
    }
  }
  await sharp(data, { raw: { width, height, channels: 3 } })
    .composite([{ input: Buffer.from(starsSvg()) }])
    .webp({ quality: 86 })
    .toFile(join(OUT, "sky.webp"));
}

await Promise.all([room("luna"), room("dante"), wing("luna"), wing("dante"), sky()]);
