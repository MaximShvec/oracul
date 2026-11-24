import type { Locale } from "@/i18n";
import type { SpreadId } from "@/lib/shared/tarot";

export type LocalText = { pt: string; es: string; en: string };

export type SpreadPosition = { id: string; name: LocalText };

export type Spread = {
  id: SpreadId;
  name: LocalText;
  positions: readonly SpreadPosition[];
};

const position = (id: string, pt: string, es: string, en: string): SpreadPosition => ({
  id,
  name: { pt, es, en },
});

export const SPREADS: readonly Spread[] = [
  {
    id: "one_card",
    name: { pt: "Uma carta", es: "Una carta", en: "One card" },
    positions: [position("card", "A carta", "La carta", "The card")],
  },
  {
    id: "three_cards",
    name: { pt: "Três cartas", es: "Tres cartas", en: "Three cards" },
    positions: [
      position("past", "O passado", "El pasado", "The past"),
      position("present", "O presente", "El presente", "The present"),
      position("future", "O futuro", "El futuro", "The future"),
    ],
  },
  {
    id: "love",
    name: { pt: "Amor", es: "Amor", en: "Love" },
    positions: [
      position("you", "Você", "Tú", "You"),
      position("other", "A outra pessoa", "La otra persona", "The other person"),
      position("relationship", "A relação", "La relación", "The relationship"),
      position("obstacle", "O obstáculo", "El obstáculo", "The obstacle"),
      position("future", "O futuro", "El futuro", "The future"),
    ],
  },
  {
    id: "celtic_cross",
    name: { pt: "Cruz celta", es: "Cruz celta", en: "Celtic cross" },
    positions: [
      position("present", "O presente", "El presente", "The present"),
      position("challenge", "O desafio", "El desafío", "The challenge"),
      position("foundation", "A base", "La base", "The foundation"),
      position("recent_past", "O passado recente", "El pasado reciente", "The recent past"),
      position("crown", "A coroa", "La corona", "The crown"),
      position("near_future", "O futuro próximo", "El futuro cercano", "The near future"),
      position("self", "Você", "Tú", "You"),
      position("environment", "O ambiente", "El entorno", "The environment"),
      position("hopes", "Esperanças e medos", "Esperanzas y miedos", "Hopes and fears"),
      position("outcome", "O desfecho", "El resultado", "The outcome"),
    ],
  },
];

const byId = new Map(SPREADS.map((spread) => [spread.id, spread]));

export function spreadById(id: string): Spread | null {
  return byId.get(id as SpreadId) ?? null;
}

export function textOf(text: LocalText, locale: Locale): string {
  if (locale === "es") return text.es;
  if (locale === "en") return text.en;
  return text.pt;
}
