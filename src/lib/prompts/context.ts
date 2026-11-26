import { characters, type CharacterId } from "@/lib/shared/characters";
import type { Gender } from "@/lib/shared/profile";
import type { Locale } from "@/i18n";
import { fillTemplate } from "./fill";
import { templates } from "./templates.generated";

export const MODES = [
  "welcome",
  "general",
  "tarot",
  "dream",
  "natal",
  "compatibility",
  "daily",
  "numerology",
] as const;

export type ChatMode = (typeof MODES)[number];

export type PromptMessage = { role: "system" | "user" | "assistant"; content: string };

const CHARS_PER_TOKEN = 3.5;
const HISTORY_TOKEN_BUDGET = 3000;

const localeNames: Record<Locale, { name: string; country: string }> = {
  "pt-BR": { name: "Brazilian Portuguese", country: "Brazil" },
  es: { name: "Latin American Spanish", country: "Latin America" },
  en: { name: "English", country: "the user's country" },
};

export function localeName(locale: Locale): string {
  return localeNames[locale].name;
}

export type ChatContextInput = {
  characterId: CharacterId;
  mode: ChatMode;
  locale: Locale;
  user: { name: string; gender: Gender; sign: string | null };
  memory: { key: string; value: string }[];
  summary?: string | null;
  history: { role: "user" | "assistant"; content: string }[];
  modeData?: string | null;
  vars?: Record<string, string | undefined>;
  now: Date;
};

function trimHistory(history: ChatContextInput["history"]): ChatContextInput["history"] {
  const budget = HISTORY_TOKEN_BUDGET * CHARS_PER_TOKEN;
  const kept: ChatContextInput["history"] = [];
  let used = 0;
  for (let index = history.length - 1; index >= 0; index -= 1) {
    const message = history[index];
    if (!message) continue;
    if (kept.length > 0 && used + message.content.length > budget) break;
    kept.push(message);
    used += message.content.length;
  }
  return kept.reverse();
}

export function buildChatContext(input: ChatContextInput): {
  messages: PromptMessage[];
  debug: { staticPrefix: string; historyChars: number; dropped: number };
} {
  const locale = localeNames[input.locale];
  const character = characters[input.characterId];
  const vars: Record<string, string | undefined> = {
    locale: input.locale,
    locale_name: locale.name,
    country: locale.country,
    date: input.now.toISOString().slice(0, 10),
    ...input.vars,
  };

  const persona =
    input.characterId === "luna" ? templates.persona_luna : templates.persona_dante;
  const mode = templates[`mode_${input.mode}`];
  const staticPrefix = [templates.base_system, persona, mode]
    .map((part) => fillTemplate(part, vars))
    .join("\n\n");

  const sign = input.user.sign ?? "unknown";
  const profile = [
    "USER PROFILE:",
    `Name: ${input.user.name}`,
    `Gender: ${input.user.gender}`,
    `Sun sign: ${sign}`,
    `Address the user as: "${character.address[input.user.gender]}"`,
    `Today: ${vars.date}`,
  ].join("\n");

  const messages: PromptMessage[] = [
    { role: "system", content: staticPrefix },
    { role: "system", content: profile },
  ];

  if (input.memory.length > 0) {
    const lines = input.memory.map((fact) => `- ${fact.key}: ${fact.value}`).join("\n");
    messages.push({ role: "system", content: `MEMORY:\n${lines}` });
  }
  if (input.modeData && input.modeData.trim().length > 0) {
    messages.push({ role: "system", content: `MODE DATA:\n${input.modeData.trim()}` });
  }
  if (input.summary && input.summary.trim().length > 0) {
    messages.push({
      role: "system",
      content: `CONVERSATION SUMMARY:\n${input.summary.trim()}`,
    });
  }

  const history = trimHistory(input.history);
  for (const message of history) messages.push(message);

  return {
    messages,
    debug: {
      staticPrefix,
      historyChars: history.reduce((sum, message) => sum + message.content.length, 0),
      dropped: input.history.length - history.length,
    },
  };
}

export function renderTemplate(
  id: keyof typeof templates,
  vars: Record<string, string | undefined>,
): string {
  return fillTemplate(templates[id], vars);
}
