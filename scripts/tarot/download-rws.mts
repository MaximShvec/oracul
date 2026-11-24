import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "../..");
const OUT = join(ROOT, "assets-src/tarot/rws");
const CATEGORY = "Category:Rider-Waite tarot deck (Roses & Lilies)";
const USER_AGENT =
  "oracul-dev/1.0 (https://github.com/MaximShvec/oracul) tarot-deck-download";
const PAUSE_MS = 1500;

type Page = { title: string; imageinfo?: { url: string }[] };

async function listFiles(): Promise<{ title: string; url: string }[]> {
  const params = new URLSearchParams({
    action: "query",
    generator: "categorymembers",
    gcmtitle: CATEGORY,
    gcmlimit: "500",
    prop: "imageinfo",
    iiprop: "url",
    format: "json",
  });
  const res = await fetch(`https://commons.wikimedia.org/w/api.php?${params}`, {
    headers: { "User-Agent": USER_AGENT },
  });
  if (!res.ok) throw new Error(`Commons API: ${res.status}`);
  const data = (await res.json()) as { query: { pages: Record<string, Page> } };
  return Object.values(data.query.pages)
    .filter((p) => /^File:RWS1909 - /.test(p.title) && p.imageinfo?.[0])
    .map((p) => ({ title: p.title.replace(/^File:/, ""), url: p.imageinfo![0].url }))
    .sort((a, b) => a.title.localeCompare(b.title));
}

async function download(title: string, url: string): Promise<Buffer> {
  for (let attempt = 1; attempt <= 6; attempt++) {
    const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
    if (res.ok) return Buffer.from(await res.arrayBuffer());
    if (res.status !== 429 && res.status < 500)
      throw new Error(`${title}: ${res.status}`);
    const retryAfter = Number(res.headers.get("retry-after"));
    const waitSec =
      Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : 10 * attempt;
    console.log(`  ${title}: ${res.status}, жду ${waitSec} с (попытка ${attempt})`);
    await new Promise((r) => setTimeout(r, waitSec * 1000));
  }
  throw new Error(`${title}: не удалось скачать`);
}

async function main(): Promise<void> {
  mkdirSync(OUT, { recursive: true });
  const files = await listFiles();
  console.log(`Найдено карт: ${files.length}`);
  for (const file of files) {
    const target = join(OUT, file.title);
    if (existsSync(target)) continue;
    writeFileSync(target, await download(file.title, file.url));
    console.log(`+ ${file.title}`);
    await new Promise((r) => setTimeout(r, PAUSE_MS));
  }
  console.log("Готово.");
}

await main();
