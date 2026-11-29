import "server-only";
import { and, desc, eq } from "drizzle-orm";
import type { AssistantFinished } from "@/lib/chat/after";
import { getDb } from "@/lib/db";
import { dreams, messages } from "@/lib/db/schema";
import { recordLlmCost } from "@/lib/billing/llm-usage";
import { completeJson } from "@/lib/llm";
import { renderTemplate } from "@/lib/prompts";
import {
  dreamSymbolsSchema,
  canonicalSymbols,
  formatPastDreams,
  isClarifyingQuestion,
  normalizeSymbol,
  type PastDream,
} from "@/lib/shared/dreams";

export async function pastDreamsModeData(userId: string): Promise<string | null> {
  const rows = await getDb()
    .select()
    .from(dreams)
    .where(eq(dreams.userId, userId))
    .orderBy(desc(dreams.createdAt))
    .limit(5);
  const past: PastDream[] = rows.map((row) => ({
    dreamedOn: row.dreamedOn,
    symbols: row.symbols,
    mood: row.mood,
  }));
  return formatPastDreams(past);
}

async function dreamText(conversationId: string, latestUserText: string): Promise<string> {
  const rows = await getDb()
    .select()
    .from(messages)
    .where(eq(messages.conversationId, conversationId))
    .orderBy(desc(messages.createdAt))
    .limit(12);
  const parts: string[] = [];
  let skippedAssistant = false;
  for (const row of rows) {
    if (row.role === "assistant") {
      if (!skippedAssistant) {
        skippedAssistant = true;
        continue;
      }
      if (isClarifyingQuestion(row.content)) continue;
      break;
    }
    if (row.role === "user" && row.mode === "dream") parts.push(row.content);
  }
  const joined = parts.reverse().join("\n").trim();
  return joined || latestUserText.trim();
}

export async function saveDreamAfterReply(event: AssistantFinished): Promise<void> {
  if (event.mode !== "dream") return;
  if (isClarifyingQuestion(event.assistantMessage)) return;
  const text = await dreamText(event.conversationId, event.userMessage);
  if (text.length < 8) return;

  const result = await completeJson({
    profile: "utility",
    schema: dreamSymbolsSchema,
    messages: [
      {
        role: "user",
        content: renderTemplate("dream_symbols", { dream_text: text }),
      },
    ],
  });
  await recordLlmCost("dream_symbols", event.userId, {
    costUsd: result.costUsd,
    model: result.model,
    usage: result.usage,
  });
  const symbols = canonicalSymbols(
    result.data.symbols
      .map((symbol) => normalizeSymbol(symbol))
      .filter((symbol): symbol is string => Boolean(symbol)),
  ).slice(0, 6);
  if (symbols.length === 0) return;

  const latest = await getDb()
    .select({ id: messages.id })
    .from(messages)
    .where(
      and(eq(messages.conversationId, event.conversationId), eq(messages.role, "assistant")),
    )
    .orderBy(desc(messages.createdAt))
    .limit(1);

  await getDb().insert(dreams).values({
    userId: event.userId,
    messageId: latest[0]?.id ?? null,
    text,
    symbols,
    mood: result.data.mood,
    dreamedOn: new Date().toISOString().slice(0, 10),
  });
}

export async function listDreams(userId: string) {
  const rows = await getDb()
    .select()
    .from(dreams)
    .where(eq(dreams.userId, userId))
    .orderBy(desc(dreams.createdAt))
    .limit(50);
  const counts = new Map<string, number>();
  for (const row of rows) {
    for (const symbol of canonicalSymbols(row.symbols)) {
      counts.set(symbol, (counts.get(symbol) ?? 0) + 1);
    }
  }
  const recurring = [...counts.entries()]
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([symbol, count]) => ({ symbol, count }));
  return {
    dreams: rows.map((row) => ({
      id: row.id,
      text: row.text,
      symbols: canonicalSymbols(row.symbols),
      mood: row.mood,
      createdAt: row.createdAt.toISOString(),
    })),
    recurring,
  };
}
