import { z } from "zod";

export const dreamMoods = [
  "fear",
  "joy",
  "sadness",
  "anxiety",
  "calm",
  "confusion",
  "desire",
  "mixed",
] as const;

export const dreamMoodSchema = z.enum(dreamMoods);

export type DreamMood = z.infer<typeof dreamMoodSchema>;

export const dreamSymbolsSchema = z.object({
  symbols: z.array(z.string()).min(1).max(6),
  mood: dreamMoodSchema,
});

export type PastDream = {
  dreamedOn: string | null;
  symbols: string[];
  mood: string | null;
};

/** Короткий вопрос персонажа — ещё не толкование, сон пока не записываем. */
export function isClarifyingQuestion(text: string): boolean {
  const words = text.trim().split(/\s+/).filter(Boolean);
  return words.length > 0 && words.length <= 40 && text.includes("?");
}

export function normalizeSymbol(raw: string): string | null {
  const cleaned = raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  if (cleaned.length < 2 || cleaned.length > 40) return null;
  return cleaned;
}

// Модель называет один образ по-разному (water, rising_water, dark_sea). Для поиска
// повторов сводим близкие образы к одному ключу.
const SYMBOL_ALIASES: Record<string, string> = {
  sea: "water",
  ocean: "water",
  river: "water",
  lake: "water",
  rain: "water",
  flood: "water",
  wave: "water",
  waves: "water",
  swimming: "water",
  drowning: "water",
  tsunami: "water",
  pool: "water",
  leak: "water",
  snakes: "snake",
  serpent: "snake",
  teeth: "tooth",
  dogs: "dog",
  cats: "cat",
  babies: "baby",
  child: "baby",
  car: "vehicle",
  bus: "vehicle",
  train: "vehicle",
  flying: "flight",
  falling: "fall",
  chase: "chase",
  chased: "chase",
  chasing: "chase",
  home: "house",
  ex: "ex_partner",
  ex_boyfriend: "ex_partner",
  ex_girlfriend: "ex_partner",
  ex_husband: "ex_partner",
  ex_wife: "ex_partner",
  dead_person: "death",
  funeral: "death",
};

const CANONICAL = new Set([...Object.values(SYMBOL_ALIASES), "forest", "fire", "tooth"]);

export function canonicalSymbol(raw: string): string {
  const key = normalizeSymbol(raw) ?? raw;
  const whole = SYMBOL_ALIASES[key];
  if (whole) return whole;
  if (CANONICAL.has(key)) return key;
  const tokens = key.split("_");
  for (const token of tokens) {
    const alias = SYMBOL_ALIASES[token];
    if (alias) return alias;
    if (CANONICAL.has(token)) return token;
  }
  // «living_room», «dark_forest»: существительное в английских названиях стоит в конце.
  return tokens[tokens.length - 1] ?? key;
}

export function canonicalSymbols(symbols: string[]): string[] {
  return [...new Set(symbols.map((symbol) => canonicalSymbol(symbol)))];
}

export function formatPastDreams(input: PastDream[]): string | null {
  if (input.length === 0) return null;
  const dreams = input.map((dream) => ({
    ...dream,
    symbols: canonicalSymbols(dream.symbols),
  }));
  const lines = dreams.map((dream) => {
    const symbols = dream.symbols.length > 0 ? dream.symbols.join(", ") : "none";
    const mood = dream.mood ?? "unknown";
    const date = dream.dreamedOn ?? "undated";
    return `- ${date}: symbols [${symbols}], mood ${mood}`;
  });
  const counts = new Map<string, number>();
  for (const dream of dreams) {
    for (const symbol of new Set(dream.symbols)) {
      counts.set(symbol, (counts.get(symbol) ?? 0) + 1);
    }
  }
  const recurring = [...counts.entries()]
    .filter(([, count]) => count >= 2)
    .map(([symbol]) => symbol);
  const tail =
    recurring.length > 0 ? `\nRECURRING: ${recurring.join(", ")}` : "";
  return `PAST DREAMS (most recent first):\n${lines.join("\n")}${tail}`;
}

export const dreamViewSchema = z.object({
  id: z.uuid(),
  text: z.string(),
  symbols: z.array(z.string()),
  mood: z.string().nullable(),
  createdAt: z.string(),
});

export type DreamView = z.infer<typeof dreamViewSchema>;

export const dreamListSchema = z.object({
  dreams: z.array(dreamViewSchema),
  recurring: z.array(z.object({ symbol: z.string(), count: z.number().int() })),
});
