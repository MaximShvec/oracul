import "server-only";
import { recordLlmCost, type LlmUsageKind } from "@/lib/billing/llm-usage";
import { computeTransits, type NatalChart } from "@/lib/astro";
import type { SignName } from "@/lib/astro/angles";
import { streamCompletion, type ChatMessage } from "@/lib/llm";
import {
  buildChatContext,
  localeName,
  parseEmotionTag,
  renderTemplate,
} from "@/lib/prompts";
import { leakedPrompt } from "@/lib/safety/filter";
import type { CharacterId, Gender } from "@/lib/shared/profile";
import type { Locale } from "@/i18n";
import { formatSkyForSign, formatTransitsToNatal } from "./text";

async function collect(
  messages: ChatMessage[],
  kind: LlmUsageKind,
  userId: string | null,
  signal?: AbortSignal,
): Promise<string> {
  let text = "";
  let costUsd = 0;
  let model: string | undefined;
  for await (const event of streamCompletion({
    profile: "interpret",
    messages,
    signal,
  })) {
    if (event.type === "token") text += event.text;
    else {
      costUsd = event.costUsd;
      model = event.model;
    }
  }
  // Платим за вызов, даже если текст потом отбракован.
  await recordLlmCost(kind, userId, { costUsd, model });
  const clean = parseEmotionTag(text).text.trim();
  if (!clean) throw new Error("empty completion");
  if (leakedPrompt(clean)) throw new Error("completion leaked the prompt");
  return clean;
}

/** Полдень в Бразилии: небо этого часа описывает «день» для всех знаков. */
export function transitMoment(date: string): Date {
  return new Date(`${date}T15:00:00.000Z`);
}

export async function generateSignText(input: {
  date: string;
  sign: SignName;
  locale: Locale;
  userId?: string | null;
  signal?: AbortSignal;
}): Promise<string> {
  const snapshot = computeTransits(transitMoment(input.date));
  const system = renderTemplate("daily_sign", {
    sign: input.sign,
    date: input.date,
    locale_name: localeName(input.locale),
    transits: formatSkyForSign(snapshot, input.sign),
  });
  return collect(
    [
      { role: "system", content: system },
      { role: "user", content: `Write the horoscope for ${input.sign}.` },
    ],
    "daily_sign",
    input.userId ?? null,
    input.signal,
  );
}

export async function generatePersonalMessage(input: {
  date: string;
  chart: NatalChart;
  characterId: CharacterId;
  locale: Locale;
  user: { name: string; gender: Gender; sign: string | null };
  userId: string;
  signal?: AbortSignal;
}): Promise<string> {
  const now = new Date();
  const snapshot = computeTransits(now, input.chart);
  const context = buildChatContext({
    characterId: input.characterId,
    mode: "daily",
    locale: input.locale,
    user: input.user,
    memory: [],
    history: [],
    modeData: `${formatTransitsToNatal(snapshot)}\n\nSHAPE: one finished message of 60–90 words, at most 3 short paragraphs. Do not end with a question. No emojis. Name only the one or two transits that matter most.`,
    vars: { date: input.date },
    now,
  });
  return collect(
    [...context.messages, { role: "user", content: "Write my message of the day." }],
    "daily_personal",
    input.userId,
    input.signal,
  );
}
