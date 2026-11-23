import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { ffmpeg, probeDuration, seamQuality } from "./ffmpeg-tools.mts";

const ROOT = resolve(import.meta.dirname, "../..");
const SRC = join(ROOT, "assets-src/video");
const OUT = join(ROOT, "assets-out/characters");
const TRIM_FILE = join(import.meta.dirname, "trim.json");
const VERSION = "v1";
const WIDTH = 720;
const HEIGHT = 1280;
const FPS = 24;
const CROSSFADE_SEC = 0.5;
// Wan в последних 2–3 кадрах резко подтягивает картинку к последнему кадру
const DEFAULT_TAIL_TRIM_SEC = 0.15;
const MAX_BYTES = 2 * 1024 * 1024;
const SEAM_MARGIN = 0.05;

type Entry = { mp4: string; webm: string; poster: string; duration: number };
type Manifest = Record<string, Record<string, Entry[]>>;
type Trim = Record<string, { start?: number; end?: number }>;

const args = process.argv.slice(2);
const crossfadeLoop = args.includes("--crossfade-loop");
const only = args.filter((a) => !a.startsWith("--"));

function buildFilter(duration: number): string {
  const base = `scale=${WIDTH}:${HEIGHT}:force_original_aspect_ratio=increase,crop=${WIDTH}:${HEIGHT},fps=${FPS},setsar=1,format=yuv420p`;
  if (!crossfadeLoop) return `[0:v]${base}[v]`;
  const x = CROSSFADE_SEC;
  const reset = "setpts=PTS-STARTPTS";
  const tailStart = (duration - x).toFixed(3);
  return [
    `[0:v]${base},split=3[h][m][t]`,
    `[h]trim=0:${x},${reset}[head]`,
    `[m]trim=${x}:${tailStart},${reset}[mid]`,
    `[t]trim=${tailStart}:${duration.toFixed(3)},${reset}[tail]`,
    `[tail][head]xfade=transition=fade:duration=${x}:offset=0[blend]`,
    `[blend][mid]concat=n=2:v=1:a=0[v]`,
  ].join(";");
}

function processClip(
  character: string,
  file: string,
  trim: Trim,
  manifest: Manifest,
  tmp: string,
): void {
  const match = /^([a-z]+)(?:_(\d+))?_raw\.mp4$/.exec(file);
  if (!match) return;
  const [, state, variant] = match;
  const name = variant ? `${state}_${variant}` : state;
  const input = join(SRC, character, file);
  const t = trim[`${character}/${name}`] ?? {};
  const start = t.start ?? 0;
  const end = t.end ?? probeDuration(input) - DEFAULT_TAIL_TRIM_SEC;
  const duration = end - start;
  if (crossfadeLoop && duration <= CROSSFADE_SEC * 2) {
    throw new Error(`${character}/${name}: слишком короткий для --crossfade-loop`);
  }

  const outDir = join(OUT, character, VERSION);
  mkdirSync(outDir, { recursive: true });
  const mp4 = join(outDir, `${name}.mp4`);
  const webm = join(outDir, `${name}.webm`);
  const poster = join(outDir, `${name}.jpg`);
  const common = [
    "-ss",
    String(start),
    "-t",
    String(duration),
    "-i",
    input,
    "-filter_complex",
    buildFilter(duration),
    "-map",
    "[v]",
    "-an",
  ];

  ffmpeg([
    ...common,
    "-c:v",
    "libx264",
    "-profile:v",
    "high",
    "-crf",
    "26",
    "-preset",
    "slow",
    "-pix_fmt",
    "yuv420p",
    "-movflags",
    "+faststart",
    mp4,
  ]);
  ffmpeg([
    ...common,
    "-c:v",
    "libvpx-vp9",
    "-crf",
    "34",
    "-b:v",
    "0",
    "-row-mt",
    "1",
    webm,
  ]);
  ffmpeg(["-i", mp4, "-frames:v", "1", "-q:v", "4", poster]);

  const outDuration = probeDuration(mp4);
  const { seam: ssim, middle } = seamQuality(mp4, outDuration, tmp);
  const notes: string[] = [];
  if (ssim < middle - SEAM_MARGIN)
    notes.push(
      `шов хуже середины ролика (${ssim.toFixed(2)} против ${middle.toFixed(2)}), попробуйте --crossfade-loop`,
    );
  for (const f of [mp4, webm]) {
    if (statSync(f).size > MAX_BYTES) notes.push(`${f.split(".").pop()} > 2 МБ`);
  }
  const sizes = `mp4 ${(statSync(mp4).size / 1048576).toFixed(2)} МБ, webm ${(statSync(webm).size / 1048576).toFixed(2)} МБ`;
  console.log(
    `${character}/${name}: ${outDuration.toFixed(2)} с, ${sizes}, шов ${ssim.toFixed(2)} / середина ${middle.toFixed(2)}${notes.length ? `  ⚠ ${notes.join("; ")}` : ""}`,
  );

  const base = `characters/${character}/${VERSION}/${name}`;
  const entry: Entry = {
    mp4: `${base}.mp4`,
    webm: `${base}.webm`,
    poster: `${base}.jpg`,
    duration: Number(outDuration.toFixed(2)),
  };
  (manifest[character] ??= {})[state] ??= [];
  manifest[character][state].push(entry);
}

function main(): void {
  if (!existsSync(SRC)) {
    console.error(`Нет каталога ${SRC}`);
    process.exit(1);
  }
  const trim: Trim = existsSync(TRIM_FILE)
    ? JSON.parse(readFileSync(TRIM_FILE, "utf8"))
    : {};
  const manifestPath = join(OUT, "manifest.json");
  const manifest: Manifest =
    existsSync(manifestPath) && only.length
      ? JSON.parse(readFileSync(manifestPath, "utf8"))
      : {};
  const tmp = mkdtempSync(join(tmpdir(), "oracul-video-"));
  try {
    for (const character of readdirSync(SRC).sort()) {
      if (!statSync(join(SRC, character)).isDirectory()) continue;
      if (only.length && !only.includes(character)) continue;
      manifest[character] = {};
      for (const file of readdirSync(join(SRC, character)).sort()) {
        processClip(character, file, trim, manifest, tmp);
      }
    }
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
  mkdirSync(OUT, { recursive: true });
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  const template = readFileSync(
    join(import.meta.dirname, "preview.template.html"),
    "utf8",
  );
  const previewPath = join(ROOT, "assets-out/preview.html");
  writeFileSync(
    previewPath,
    template.replace("/*MANIFEST*/", () => JSON.stringify(manifest)),
  );
  console.log(`Готово. Манифест: ${manifestPath}\nПредпросмотр: ${previewPath}`);
}

main();
