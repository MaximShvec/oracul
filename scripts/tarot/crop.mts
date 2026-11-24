import sharp from "sharp";

export type Box = { left: number; top: number; width: number; height: number };

// У всех сканов RWS 1909 по краю карты идёт тонкая чёрная линия, вокруг неё белое поле.
// Линию находим по пикам тёмных пикселей в крайних полосах скана.
const DARK = 120;
const MIN_ASPECT = 0.535;
const MAX_ASPECT = 0.575;
const LINE_SHARE = 0.3;
const INSET = 5;

/** Первая линия от края, где доля тёмных пикселей превышает порог. -1 — не найдена. */
function outermost(
  profile: Float64Array,
  from: number,
  to: number,
  fromEnd: boolean,
): number {
  if (fromEnd) {
    for (let i = to - 1; i >= from; i--) if (profile[i] >= LINE_SHARE) return i;
  } else {
    for (let i = from; i < to; i++) if (profile[i] >= LINE_SHARE) return i;
  }
  return -1;
}

export async function detectCardBox(
  file: string,
): Promise<{ box: Box; reliable: boolean }> {
  const { data, info } = await sharp(file)
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const cols = new Float64Array(w);
  const rows = new Float64Array(h);
  const y0 = Math.floor(h * 0.1);
  const y1 = Math.floor(h * 0.9);
  const x0 = Math.floor(w * 0.1);
  const x1 = Math.floor(w * 0.9);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[y * w + x] >= DARK) continue;
      if (y >= y0 && y < y1) cols[x] += 1 / (y1 - y0);
      if (x >= x0 && x < x1) rows[y] += 1 / (x1 - x0);
    }
  }
  const left = outermost(cols, 0, Math.floor(w * 0.12), false);
  const right = outermost(cols, Math.floor(w * 0.88), w, true);
  const top = outermost(rows, 0, Math.floor(h * 0.08), false);
  const bottom = outermost(rows, Math.floor(h * 0.92), h, true);
  if ([left, right, top, bottom].includes(-1))
    return { box: fallbackBox(w, h), reliable: false };

  const box: Box = {
    left: left + INSET,
    top: top + INSET,
    width: right - left - INSET * 2,
    height: bottom - top - INSET * 2,
  };
  const aspect = (right - left) / (bottom - top);
  return { box, reliable: aspect >= MIN_ASPECT && aspect <= MAX_ASPECT };
}

/** Запасной вариант, когда линию найти не удалось: типовые поля сканов. */
export function fallbackBox(width: number, height: number): Box {
  const left = Math.round(width * 0.035);
  const top = Math.round(height * 0.025);
  return { left, top, width: width - left * 2, height: height - top * 2 };
}
