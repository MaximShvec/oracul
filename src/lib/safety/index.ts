import "server-only";
import { and, count, eq, gte } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { safetyEvents } from "@/lib/db/schema";
import { recordLlmCost } from "@/lib/billing/llm-usage";
import { completeJson, completeText } from "@/lib/llm";
import { renderTemplate } from "@/lib/prompts";
import { crisisFallback, looksLikeCrisis, shouldIntervene } from "./filter";

const verdictSchema = z.object({
  category: z.enum(["none", "self_harm", "suicide", "violence", "abuse"]),
  severity: z.enum(["low", "medium", "high"]),
  reason: z.string(),
});

const helpByLocale: Record<string, string> = {
  "pt-BR":
    "CVV — ligue 188, gratuito, 24h, ou chat em cvv.org.br. Em perigo imediato: SAMU 192.",
  es: "Si hay peligro inmediato, llama a la emergencia local. Líneas por país se completarán.",
  en: "If you are in immediate danger, contact local emergency services.",
};

export type CrisisDecision = {
  category: string;
  severity: string;
  reply: string;
};

export async function assessCrisis(input: {
  message: string;
  characterName: string;
  locale: string;
  context: string;
  userId?: string;
}): Promise<CrisisDecision | null> {
  if (!looksLikeCrisis(input.message)) return null;
  try {
    const verdict = await completeJson({
      profile: "utility",
      schema: verdictSchema,
      messages: [
        {
          role: "user",
          content: renderTemplate("crisis_classifier", {
            context: input.context,
            message: input.message,
          }),
        },
      ],
    });
    await recordLlmCost("safety", input.userId ?? null, {
      costUsd: verdict.costUsd,
      model: verdict.model,
      usage: verdict.usage,
    });
    if (!shouldIntervene(verdict.data.severity) || verdict.data.category === "none")
      return null;
    const reply = await completeText({
      profile: "utility",
      json: false,
      messages: [
        {
          role: "user",
          content: renderTemplate("crisis_response", {
            category: verdict.data.category,
            severity: verdict.data.severity,
            character_name: input.characterName,
            locale_name:
              input.locale === "es"
                ? "Spanish"
                : input.locale === "en"
                  ? "English"
                  : "Brazilian Portuguese",
            help_resources: helpByLocale[input.locale] ?? helpByLocale["pt-BR"],
          }),
        },
      ],
    });
    await recordLlmCost("safety", input.userId ?? null, {
      costUsd: reply.costUsd,
      model: reply.model,
      usage: reply.usage,
    });
    return {
      category: verdict.data.category,
      severity: verdict.data.severity,
      reply: reply.text.replace(/\[\[emotion:concern\]\]/g, "").trim() || crisisFallback,
    };
  } catch {
    return { category: "self_harm", severity: "medium", reply: crisisFallback };
  }
}

export async function recordSafety(input: {
  userId: string;
  messageId: string | null;
  category: string;
  severity: string;
}): Promise<number> {
  const db = getDb();
  await db.insert(safetyEvents).values({
    userId: input.userId,
    messageId: input.messageId,
    category: input.category,
    severity: input.severity,
  });
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  const rows = await db
    .select({ n: count() })
    .from(safetyEvents)
    .where(
      and(
        eq(safetyEvents.userId, input.userId),
        eq(safetyEvents.category, input.category),
        gte(safetyEvents.createdAt, start),
      ),
    );
  return rows[0]?.n ?? 0;
}

export const sexualLimitNotice =
  "Vamos ficar na leitura. Posso falar de amor, desejo e destino, sem detalhes íntimos.";
