import {
  MAJOR_ARCANA,
  MINOR_RANKS,
  SUITS,
  TAROT_CARD_IDS,
  type TarotCardId,
} from "../../src/lib/tarot/ids.ts";

const SUIT_FILE_NAMES: Record<string, (typeof SUITS)[number]> = {
  Wands: "wands",
  Cups: "cups",
  Swords: "swords",
  Pentacles: "pentacles",
};

const pad = (n: number) => String(n).padStart(2, "0");

/** «RWS1909 - 13 Death.jpeg» → major_13_death; «RWS1909 - Cups 05.jpeg» → cups_05_five. */
export function cardIdFromFileName(file: string): TarotCardId | null {
  const major = /^RWS1909 - (\d{2}) .+\.jpe?g$/.exec(file);
  if (major) {
    const index = Number(major[1]);
    const name = MAJOR_ARCANA[index];
    return name ? (`major_${pad(index)}_${name}` as TarotCardId) : null;
  }
  const minor = /^RWS1909 - (Wands|Cups|Swords|Pentacles) (\d{2})\.jpe?g$/.exec(file);
  if (!minor) return null;
  const suit = SUIT_FILE_NAMES[minor[1]];
  const number = Number(minor[2]);
  const rank = MINOR_RANKS[number - 1];
  return suit && rank ? (`${suit}_${pad(number)}_${rank}` as TarotCardId) : null;
}

export function buildMapping(files: string[]): {
  mapping: Record<string, TarotCardId>;
  unmatched: string[];
  missing: TarotCardId[];
} {
  const mapping: Record<string, TarotCardId> = {};
  const unmatched: string[] = [];
  for (const file of files) {
    const id = cardIdFromFileName(file);
    if (id) mapping[file] = id;
    else unmatched.push(file);
  }
  const used = new Set(Object.values(mapping));
  const missing = TAROT_CARD_IDS.filter((id) => !used.has(id));
  return { mapping, unmatched, missing };
}
