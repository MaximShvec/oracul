import { mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import sharp from "sharp";

// Процедурные текстуры дыма и зерна для интерфейса.
// Запуск: pnpm ui:smoke. Результат лежит в public/fx/ и коммитится.
const ROOT = resolve(import.meta.dirname, "../..");
const OUT = join(ROOT, "public/fx");
mkdirSync(OUT, { recursive: true });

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

function makeNoise(seed: number) {
  const random = rng(seed);
  const perm = new Uint8Array(512);
  const base = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [base[i], base[j]] = [base[j], base[i]];
  }
  for (let i = 0; i < 512; i += 1) perm[i] = base[i & 255];
  const grads = Array.from({ length: 256 }, () => {
    const angle = random() * Math.PI * 2;
    return [Math.cos(angle), Math.sin(angle)] as const;
  });
  const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  const dot = (ix: number, iy: number, x: number, y: number) => {
    const g = grads[perm[(perm[ix & 255] + iy) & 511]];
    return g[0] * (x - ix) + g[1] * (y - iy);
  };
  const noise = (x: number, y: number) => {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const sx = fade(x - x0);
    const sy = fade(y - y0);
    const a = dot(x0, y0, x, y) + sx * (dot(x0 + 1, y0, x, y) - dot(x0, y0, x, y));
    const b =
      dot(x0, y0 + 1, x, y) + sx * (dot(x0 + 1, y0 + 1, x, y) - dot(x0, y0 + 1, x, y));
    return a + sy * (b - a);
  };
  return (x: number, y: number, octaves = 5) => {
    let sum = 0;
    let amp = 0.5;
    let freq = 1;
    for (let o = 0; o < octaves; o += 1) {
      sum += amp * noise(x * freq, y * freq);
      freq *= 2.03;
      amp *= 0.5;
    }
    return sum;
  };
}

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

async function puff(file: string, seed: number, tint: [number, number, number]) {
  const size = 384;
  const fbm = makeNoise(seed);
  const data = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const u = x / size - 0.5;
      const v = y / size - 0.5;
      const px = u * 2.2;
      const py = v * 2.2;
      // Двойное искажение координат даёт завитки, похожие на дым.
      const qx = fbm(px + 1.7, py + 9.2, 4);
      const qy = fbm(px + 8.3, py + 2.8, 4);
      const rx = fbm(px + 2.6 * qx + 1.2, py + 2.6 * qy + 7.1, 4);
      const density = smoothstep(-0.45, 0.55, rx + 0.1);
      const edge = fbm(px * 0.7 + 4.1, py * 0.7 + 6.3, 3);
      const radius = Math.sqrt(u * u + v * v) * 2 + edge * 0.6;
      const falloff = Math.exp(-Math.pow(radius / 0.62, 2.2));
      const alpha = 1.05 * Math.pow(density * falloff, 1.15);
      const offset = (y * size + x) * 4;
      data[offset] = tint[0];
      data[offset + 1] = tint[1];
      data[offset + 2] = tint[2];
      data[offset + 3] = Math.round(Math.min(1, alpha) * 255);
    }
  }
  await sharp(data, { raw: { width: size, height: size, channels: 4 } })
    .blur(2.5)
    .webp({ quality: 70, alphaQuality: 80 })
    .toFile(join(OUT, file));
}

async function grain() {
  const size = 160;
  const random = rng(7);
  const data = Buffer.alloc(size * size * 4);
  for (let i = 0; i < size * size; i += 1) {
    const value = Math.round(random() * 255);
    data[i * 4] = value;
    data[i * 4 + 1] = value;
    data[i * 4 + 2] = value;
    data[i * 4 + 3] = 255;
  }
  await sharp(data, { raw: { width: size, height: size, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toFile(join(OUT, "grain.png"));
}

await puff("smoke-1.webp", 11, [226, 218, 244]);
await puff("smoke-2.webp", 23, [214, 206, 238]);
await puff("smoke-3.webp", 37, [236, 228, 250]);
await puff("smoke-warm.webp", 64, [243, 206, 150]);
await grain();
console.log("Smoke and grain textures written to public/fx/");
