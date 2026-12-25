import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { tarotFacePath } from "@/lib/shared/tarot";
import { CARD_HEIGHT, CARD_WIDTH } from "./card";

function assetsBase(): string | null {
  const base = process.env.NEXT_PUBLIC_ASSETS_URL;
  return base ? base.replace(/\/$/, "") : null;
}

async function download(relative: string): Promise<Buffer | null> {
  const base = assetsBase();
  if (!base) return null;
  try {
    const response = await fetch(`${base}/${relative}`, {
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;
    return Buffer.from(await response.arrayBuffer());
  } catch {
    return null;
  }
}

// satori не читает webp надёжно, поэтому всё отдаём ему готовым PNG/JPEG в data URI.
export async function backgroundFor(characterId: string): Promise<string | null> {
  const raw = await download(`characters/${characterId}/v1/idle.jpg`);
  if (!raw) return null;
  const jpeg = await sharp(raw)
    .resize(CARD_WIDTH, CARD_HEIGHT, { fit: "cover", position: "top" })
    .jpeg({ quality: 82 })
    .toBuffer();
  return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
}

export async function cardFace(
  cardId: string,
  reversed: boolean,
): Promise<string | null> {
  const raw = await download(tarotFacePath(cardId));
  if (!raw) return null;
  let image = sharp(raw);
  if (reversed) image = image.rotate(180);
  const png = await image.png().toBuffer();
  return `data:image/png;base64,${png.toString("base64")}`;
}

/** PNG карточки весит больше мегабайта; JPEG в десять раз легче, на глаз такой же. */
export async function compressCard(png: ArrayBuffer): Promise<Buffer> {
  return sharp(png)
    .jpeg({ quality: 85, chromaSubsampling: "4:4:4", mozjpeg: true })
    .toBuffer();
}

export type CardFont = { name: string; data: Buffer; weight: 400; style: "normal" };

let fonts: Promise<CardFont[]> | undefined;

async function loadFonts(): Promise<CardFont[]> {
  const dir = path.join(process.cwd(), "public", "fonts");
  const [cinzel, cormorant] = await Promise.all([
    readFile(path.join(dir, "Cinzel.ttf")),
    readFile(path.join(dir, "CormorantGaramond.ttf")),
  ]);
  return [
    { name: "Cinzel", data: cinzel, weight: 400, style: "normal" },
    { name: "Cormorant", data: cormorant, weight: 400, style: "normal" },
  ];
}

export function cardFonts(): Promise<CardFont[]> {
  const loading = fonts ?? loadFonts();
  fonts = loading;
  loading.catch(() => {
    if (fonts === loading) fonts = undefined;
  });
  return loading;
}
