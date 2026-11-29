export const locales = ["pt-BR", "es", "en"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "pt-BR";

const ptBR = {
  "home.title": "Oracul",
  "home.description": "Tarô, sonhos e mapa astral.",
  "home.lead": "O oráculo está sendo preparado.",
  "pwa.name": "Oracul — Tarô, sonhos e mapa astral",
  "pwa.screenshotWelcome": "Luna e Dante esperam por você",
  "pwa.screenshotCards": "Tarô com cartas ilustradas",
  "offline.title": "As estrelas estão fora de alcance…",
  "offline.lead": "Sem sinal, o oráculo fica em silêncio. Volte quando a conexão voltar.",
  "offline.retry": "Tentar de novo",
} as const;

export type MessageKey = keyof typeof ptBR;

const messages = {
  "pt-BR": ptBR,
  es: {
    "home.title": "Oracul",
    "home.description": "Tarot, sueños y carta astral.",
    "home.lead": "El oráculo se está preparando.",
    "pwa.name": "Oracul — Tarot, sueños y carta astral",
    "pwa.screenshotWelcome": "Luna y Dante te esperan",
    "pwa.screenshotCards": "Tarot con cartas ilustradas",
    "offline.title": "Las estrellas están fuera de alcance…",
    "offline.lead":
      "Sin señal, el oráculo guarda silencio. Vuelve cuando regrese la conexión.",
    "offline.retry": "Intentar de nuevo",
  },
  en: {
    "home.title": "Oracul",
    "home.description": "Tarot, dreams, and the natal chart.",
    "home.lead": "The oracle is being prepared.",
    "pwa.name": "Oracul — Tarot, dreams and natal chart",
    "pwa.screenshotWelcome": "Luna and Dante are waiting for you",
    "pwa.screenshotCards": "Tarot with illustrated cards",
    "offline.title": "The stars are out of reach…",
    "offline.lead":
      "Without a signal the oracle stays silent. Come back when the connection returns.",
    "offline.retry": "Try again",
  },
} as const satisfies Record<Locale, Record<MessageKey, string>>;

export function t(key: MessageKey, locale: Locale = defaultLocale): string {
  return messages[locale][key];
}
