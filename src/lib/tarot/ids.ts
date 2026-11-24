export const MAJOR_ARCANA = [
  "fool",
  "magician",
  "high_priestess",
  "empress",
  "emperor",
  "hierophant",
  "lovers",
  "chariot",
  "strength",
  "hermit",
  "wheel_of_fortune",
  "justice",
  "hanged_man",
  "death",
  "temperance",
  "devil",
  "tower",
  "star",
  "moon",
  "sun",
  "judgement",
  "world",
] as const;

export const SUITS = ["wands", "cups", "swords", "pentacles"] as const;

export const MINOR_RANKS = [
  "ace",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "page",
  "knight",
  "queen",
  "king",
] as const;

export type Suit = (typeof SUITS)[number];
export type MajorName = (typeof MAJOR_ARCANA)[number];
export type MinorRank = (typeof MINOR_RANKS)[number];

type TwoDigits =
  | "00"
  | "01"
  | "02"
  | "03"
  | "04"
  | "05"
  | "06"
  | "07"
  | "08"
  | "09"
  | "10"
  | "11"
  | "12"
  | "13"
  | "14"
  | "15"
  | "16"
  | "17"
  | "18"
  | "19"
  | "20"
  | "21";

export type TarotCardId =
  `major_${TwoDigits}_${MajorName}` | `${Suit}_${TwoDigits}_${MinorRank}`;

const pad = (n: number) => String(n).padStart(2, "0");

export const TAROT_CARD_IDS: readonly TarotCardId[] = [
  ...MAJOR_ARCANA.map((name, i) => `major_${pad(i)}_${name}` as TarotCardId),
  ...SUITS.flatMap((suit) =>
    MINOR_RANKS.map((rank, i) => `${suit}_${pad(i + 1)}_${rank}` as TarotCardId),
  ),
];
