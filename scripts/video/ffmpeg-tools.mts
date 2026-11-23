import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

function findBinary(name: "ffmpeg" | "ffprobe"): string {
  if (!spawnSync(name, ["-version"], { stdio: "ignore" }).error) return name;
  const local = process.env.LOCALAPPDATA ?? join(homedir(), "AppData/Local");
  const packages = join(local, "Microsoft/WinGet/Packages");
  if (existsSync(packages)) {
    for (const pkg of readdirSync(packages).filter((p) => p.startsWith("Gyan.FFmpeg"))) {
      for (const sub of readdirSync(join(packages, pkg))) {
        const candidate = join(packages, pkg, sub, "bin", `${name}.exe`);
        if (existsSync(candidate)) return candidate;
      }
    }
  }
  console.error(
    `Не найден ${name}. Установите: winget install Gyan.FFmpeg и перезапустите терминал.`,
  );
  process.exit(1);
}

const FFMPEG = findBinary("ffmpeg");
const FFPROBE = findBinary("ffprobe");

function run(bin: string, args: string[]): string {
  const res = spawnSync(bin, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (res.status !== 0) throw new Error(`${bin} ${args.join(" ")}\n${res.stderr}`);
  return res.stdout + res.stderr;
}

export function ffmpeg(args: string[]): string {
  return run(FFMPEG, ["-hide_banner", "-loglevel", "error", "-y", ...args]);
}

export function probeDuration(file: string): number {
  const out = run(FFPROBE, [
    "-v",
    "error",
    "-show_entries",
    "format=duration",
    "-of",
    "csv=p=0",
    file,
  ]);
  return Number.parseFloat(out.trim());
}

function ssimOfFiles(a: string, b: string): number {
  const out = run(FFMPEG, [
    "-hide_banner",
    "-i",
    a,
    "-i",
    b,
    "-lavfi",
    "ssim",
    "-f",
    "null",
    "-",
  ]);
  const match = /All:([0-9.]+)/.exec(out);
  return match ? Number.parseFloat(match[1]) : 0;
}

function frameAt(file: string, time: number, out: string): void {
  ffmpeg(["-ss", String(Math.max(time, 0)), "-i", file, "-frames:v", "1", out]);
}

// У сгенерированных видео есть зерно и мерцание свечей: даже кадры из одного ролика
// дают SSIM ~0.7. Поэтому шов сравниваем с серединой ролика, а не с абсолютным порогом.
export function seamQuality(
  file: string,
  duration: number,
  tmp: string,
): { seam: number; middle: number } {
  const first = join(tmp, "first.png");
  const middle = join(tmp, "middle.png");
  const last = join(tmp, "last.png");
  frameAt(file, 0, first);
  frameAt(file, duration / 2, middle);
  frameAt(file, duration - 0.05, last);
  return { seam: ssimOfFiles(first, last), middle: ssimOfFiles(first, middle) };
}
