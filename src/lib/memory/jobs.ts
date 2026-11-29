import "server-only";
import { and, count, desc, eq } from "drizzle-orm";
import { z } from "zod";
import type { AssistantFinished } from "@/lib/chat/after";
import { getDb } from "@/lib/db";
import { conversations, messages, userMemory } from "@/lib/db/schema";
import { recordLlmCost } from "@/lib/billing/llm-usage";
import { completeJson, completeText } from "@/lib/llm";
import { renderTemplate } from "@/lib/prompts";
import { mergeFacts } from "./merge";

const factsSchema = z.object({
  facts: z.array(
    z.object({
      key: z.string().trim().min(1).max(80),
      value: z.string().trim().min(1).max(300),
      priority: z.number().int().min(1).max(3),
    }),
  ),
});

async function transcript(conversationId: string): Promise<string> {
  const rows = await getDb()
    .select()
    .from(messages)
    .where(eq(messages.conversationId, conversationId))
    .orderBy(desc(messages.createdAt))
    .limit(16);
  return rows
    .reverse()
    .map((row) => `${row.role}: ${row.content}`)
    .join("\n");
}

async function extractFacts(event: AssistantFinished): Promise<void> {
  const db = getDb();
  const existing = await db
    .select()
    .from(userMemory)
    .where(eq(userMemory.userId, event.userId));
  const result = await completeJson({
    profile: "utility",
    schema: factsSchema,
    messages: [
      {
        role: "user",
        content: renderTemplate("memory_extract", {
          locale: "pt-BR",
          facts_json: JSON.stringify(
            existing.map((fact) => ({ key: fact.key, value: fact.value })),
          ),
          transcript: await transcript(event.conversationId),
        }),
      },
    ],
  });
  await recordLlmCost("memory", event.userId, {
    costUsd: result.costUsd,
    model: result.model,
    usage: result.usage,
  });
  const now = Date.now();
  const merged = mergeFacts(
    existing.map((fact) => ({
      key: fact.key,
      value: fact.value,
      priority: fact.priority,
      updatedAt: fact.updatedAt.getTime(),
    })),
    result.data.facts.map((fact) => ({ ...fact, updatedAt: now })),
  );
  const keep = new Set(merged.map((fact) => fact.key));
  for (const fact of existing) {
    if (!keep.has(fact.key)) {
      await db.delete(userMemory).where(eq(userMemory.id, fact.id));
    }
  }
  for (const fact of merged) {
    await db
      .insert(userMemory)
      .values({
        userId: event.userId,
        key: fact.key,
        value: fact.value,
        priority: fact.priority,
      })
      .onConflictDoUpdate({
        target: [userMemory.userId, userMemory.key],
        set: { value: fact.value, priority: fact.priority, updatedAt: new Date() },
      });
  }
}

async function summarize(event: AssistantFinished, total: number): Promise<void> {
  const db = getDb();
  const conversation = await db
    .select()
    .from(conversations)
    .where(eq(conversations.id, event.conversationId))
    .limit(1);
  const current = conversation[0];
  const result = await completeText({
    profile: "utility",
    json: false,
    messages: [
      {
        role: "user",
        content: renderTemplate("summarize", {
          character_name: event.characterId === "dante" ? "Dante" : "Luna",
          locale: "pt-BR",
          summary: current?.summary ?? "",
          transcript: await transcript(event.conversationId),
        }),
      },
    ],
  });
  await recordLlmCost("summary", event.userId, {
    costUsd: result.costUsd,
    model: result.model,
    usage: result.usage,
  });
  await db
    .update(conversations)
    .set({
      summary: result.text.trim(),
      summaryMessageCount: total,
      updatedAt: new Date(),
    })
    .where(eq(conversations.id, event.conversationId));
}

export async function rememberAfterReply(event: AssistantFinished): Promise<void> {
  const db = getDb();
  const userCount = await db
    .select({ n: count() })
    .from(messages)
    .where(
      and(eq(messages.conversationId, event.conversationId), eq(messages.role, "user")),
    );
  const users = userCount[0]?.n ?? 0;
  if (users > 0 && users % 8 === 0) await extractFacts(event);

  const totalCount = await db
    .select({ n: count() })
    .from(messages)
    .where(eq(messages.conversationId, event.conversationId));
  const total = totalCount[0]?.n ?? 0;
  const conversation = await db
    .select()
    .from(conversations)
    .where(eq(conversations.id, event.conversationId))
    .limit(1);
  const covered = conversation[0]?.summaryMessageCount ?? 0;
  if (total > 40 && total - covered >= 20) await summarize(event, total);
}
