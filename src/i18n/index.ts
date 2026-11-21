export const locales = ["pt-BR", "es", "en"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "pt-BR";

const ptBR = {
  "home.title": "Oracul",
  "home.description": "Tarô, sonhos e mapa astral.",
  "home.lead": "O oráculo está sendo preparado.",
} as const;

export type MessageKey = keyof typeof ptBR;

const messages = {
  "pt-BR": ptBR,
  es: {
    "home.title": "Oracul",
    "home.description": "Tarot, sueños y carta astral.",
    "home.lead": "El oráculo se está preparando.",
  },
  en: {
    "home.title": "Oracul",
    "home.description": "Tarot, dreams, and the natal chart.",
    "home.lead": "The oracle is being prepared.",
  },
} as const satisfies Record<Locale, Record<MessageKey, string>>;

export function t(key: MessageKey, locale: Locale = defaultLocale): string {
  return messages[locale][key];
}
