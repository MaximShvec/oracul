import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import sharp from "sharp";
import { detectCardBox, fallbackBox } from "./crop.mts";
import { buildMapping } from "./mapping.mts";

const ROOT = resolve(import.meta.dirname, "../..");
const SRC = join(ROOT, "assets-src/tarot/rws");
const OUT = join(ROOT, "assets-out/tarot/v1");
const MAPPING_FILE = join(import.meta.dirname, "mapping.json");
const BACK_CANDIDATES = [
  join(ROOT, "assets-src/tarot/back.png"),
  join(ROOT, "assets-src/ui/card-back.png"),
  join(ROOT, "assets-src/ui/card-back.webp"),
];

// Пропорция карты 4:7; @2x — рабочий размер, 1x получается уменьшением
const W2 = 1200;
const H2 = 2100;
const W1 = 600;
const H1 = 1050;
const GOLD = "#C9A24B";
const SEPIA_MIX = 0.35;
const CORNER_RADIUS = Math.round(W2 * 0.03);
const BORDER_WIDTH = 7;
const BORDER_INSET = 14;
const WEBP_QUALITY = 84;

const SEPIA = [
  [0.393, 0.769, 0.189],
  [0.349, 0.686, 0.168],
  [0.272, 0.534, 0.131],
];

// (1 - a) * единичная матрица + a * сепия: лёгкое тёплое тонирование
const warmMatrix = SEPIA.map((row, i) =>
  row.map((v, j) => (i === j ? 1 - SEPIA_MIX : 0) + SEPIA_MIX * v),
) as [[number, number, number], [number, number, number], [number, number, number]];

const vignetteSvg = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W2}" height="${H2}">
    <defs><radialGradient id="v" cx="50%" cy="50%" r="75%">
      <stop offset="55%" stop-color="#0E0B1F" stop-opacity="0"/>
      <stop offset="100%" stop-color="#0E0B1F" stop-opacity="0.55"/>
    </radialGradient></defs>
    <rect width="100%" height="100%" fill="url(#v)"/>
  </svg>`,
);

const borderSvg = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W2}" height="${H2}">
    <rect x="${BORDER_INSET}" y="${BORDER_INSET}" width="${W2 - BORDER_INSET * 2}" height="${H2 - BORDER_INSET * 2}"
      rx="${CORNER_RADIUS - BORDER_INSET / 2}" fill="none" stroke="${GOLD}" stroke-width="${BORDER_WIDTH}"/>
  </svg>`,
);

const cornerMask = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W2}" height="${H2}">
    <rect width="${W2}" height="${H2}" rx="${CORNER_RADIUS}" fill="#fff"/>
  </svg>`,
);

async function finish(
  base: sharp.Sharp,
  name: string,
  overlays: Buffer[],
): Promise<void> {
  const composed = await base
    .composite([...overlays.map((input) => ({ input })), { input: borderSvg }])
    .png()
    .toBuffer();
  const rounded = await sharp(composed)
    .ensureAlpha()
    .composite([{ input: cornerMask, blend: "dest-in" }])
    .png()
    .toBuffer();
  await sharp(rounded)
    .webp({ quality: WEBP_QUALITY, effort: 5 })
    .toFile(join(OUT, `${name}@2x.webp`));
  await sharp(rounded)
    .resize(W1, H1)
    .webp({ quality: WEBP_QUALITY, effort: 5 })
    .toFile(join(OUT, `${name}.webp`));
}

async function stylizeCard(file: string, id: string): Promise<string | null> {
  const input = join(SRC, file);
  const detected = await detectCardBox(input);
  const meta = await sharp(input).metadata();
  const box = detected.reliable
    ? detected.box
    : fallbackBox(meta.width ?? 0, meta.height ?? 0);
  const base = sharp(input)
    .extract(box)
    .resize(W2, H2, { fit: "cover", kernel: "lanczos3" })
    .recomb(warmMatrix)
    .linear(1.06, -8);
  await finish(base, id, [vignetteSvg]);
  return detected.reliable
    ? null
    : `${id}: рамка не найдена, использована обрезка по умолчанию`;
}

async function stylizeBack(): Promise<void> {
  const source = BACK_CANDIDATES.find((p) => existsSync(p));
  if (!source)
    throw new Error(
      "Не найдена рубашка (assets-src/tarot/back.png или assets-src/ui/card-back.*)",
    );
  await finish(
    sharp(source).resize(W2, H2, { fit: "cover", kernel: "lanczos3" }),
    "back",
    [],
  );
}

async function contactSheet(ids: string[]): Promise<void> {
  const cols = 13;
  const cw = 150;
  const ch = 262;
  const gap = 8;
  const rows = Math.ceil(ids.length / cols);
  const thumbs = await Promise.all(
    ids.map(async (id, i) => ({
      input: await sharp(join(OUT, `${id}.webp`))
        .resize(cw, ch)
        .png()
        .toBuffer(),
      left: gap + (i % cols) * (cw + gap),
      top: gap + Math.floor(i / cols) * (ch + gap),
    })),
  );
  await sharp({
    create: {
      width: gap + cols * (cw + gap),
      height: gap + rows * (ch + gap),
      channels: 3,
      background: "#0E0B1F",
    },
  })
    .composite(thumbs)
    .jpeg({ quality: 85 })
    .toFile(join(ROOT, "assets-out/tarot/contact-sheet.jpg"));
}

async function main(): Promise<void> {
  if (!existsSync(SRC)) {
    console.error(
      "Нет assets-src/tarot/rws. Сначала: pnpm exec tsx scripts/tarot/download-rws.mts",
    );
    process.exit(1);
  }
  const files = readdirSync(SRC).filter((f) => /\.jpe?g$/i.test(f));
  const { mapping, unmatched, missing } = buildMapping(files);
  writeFileSync(MAPPING_FILE, `${JSON.stringify(mapping, null, 2)}\n`);
  if (unmatched.length)
    console.log(`Не сопоставлены (пропущены): ${unmatched.join(", ")}`);
  if (missing.length) {
    console.error(`Нет файлов для карт: ${missing.join(", ")}`);
    process.exit(1);
  }

  mkdirSync(OUT, { recursive: true });
  const warnings: string[] = [];
  const entries = Object.entries(mapping).sort((a, b) => a[1].localeCompare(b[1]));
  for (const [file, id] of entries) {
    const warning = await stylizeCard(file, id);
    if (warning) warnings.push(warning);
  }
  await stylizeBack();
  await contactSheet([...entries.map(([, id]) => id), "back"]);

  console.log(`Готово: ${entries.length} карт + рубашка в ${OUT}`);
  if (warnings.length)
    console.log(`Внимание:\n${warnings.map((w) => `  ${w}`).join("\n")}`);
}

await main();
