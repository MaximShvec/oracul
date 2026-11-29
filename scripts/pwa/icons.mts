import { mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import sharp from "sharp";

// Иконки PWA и скриншоты для диалога установки из WebP в assets-src/ui.
// Запуск: pnpm pwa:icons. Результат лежит в public/ и коммитится.
const ROOT = resolve(import.meta.dirname, "../..");
const UI = join(ROOT, "assets-src/ui");
const ICONS = join(ROOT, "public/icons");
const SHOTS = join(ROOT, "public/screenshots");
const BACKGROUND = { r: 16, g: 13, b: 34 };

mkdirSync(ICONS, { recursive: true });
mkdirSync(SHOTS, { recursive: true });

const source = join(UI, "icon.webp");

async function plain(size: number, file: string) {
  await sharp(source)
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toFile(join(ICONS, file));
}

// Maskable: значимая часть иконки внутри центрального круга ~80%, остальное заливка.
async function maskable(size: number, file: string) {
  const inner = Math.round(size * 0.78);
  const pad = Math.floor((size - inner) / 2);
  await sharp(source)
    .resize(inner, inner)
    .extend({
      top: pad,
      bottom: size - inner - pad,
      left: pad,
      right: size - inner - pad,
      background: BACKGROUND,
    })
    .png({ compressionLevel: 9 })
    .toFile(join(ICONS, file));
}

async function shot(from: string, file: string) {
  await sharp(join(UI, from))
    .resize(1080, 1920, { fit: "cover" })
    .webp({ quality: 80 })
    .toFile(join(SHOTS, file));
}

await plain(192, "icon-192.png");
await plain(512, "icon-512.png");
await plain(180, "apple-touch-icon.png");
await plain(32, "favicon-32.png");
await maskable(192, "maskable-192.png");
await maskable(512, "maskable-512.png");
await shot("bg-splash.webp", "splash.webp");
await shot("card-back.webp", "cards.webp");
console.log("PWA icons and screenshots written to public/");
