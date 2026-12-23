import "server-only";
import { and, desc, eq, lt } from "drizzle-orm";
import { pastDreamsModeData } from "@/lib/dreams/save";
import { getDb } from "@/lib/db";
import { conversations, messages, profiles, userMemory } from "@/lib/db/schema";
import { sunSign } from "@/lib/shared";
import type { CharacterId, Gender } from "@/lib/shared/profile";
import type { Locale } from "@/i18n";
import { buildChatContext, type ChatMode } from "@/lib/prompts";

const locales = new Set<Locale>(["pt-BR", "es", "en"]);
const genders = new Set<Gender>(["female", "male", "unspecified"]);

export async function ensureConversation(userId: string, characterId: string) {
  const db = getDb();
  const existing = await db
    .select()
    .from(conversations)
    .where(
      and(eq(conversations.userId, userId), eq(conversations.characterId, characterId)),
    )
    .limit(1);
  if (existing[0]) return existing[0];
  const inserted = await db
    .insert(conversations)
    .values({ userId, characterId })
    .returning();
  const created = inserted[0];
  if (!created) throw new Error("conversation was not created");
  return created;
}

export async function recentMessages(conversationId: string, limit = 30) {
  const rows = await getDb()
    .select()
    .from(messages)
    .where(eq(messages.conversationId, conversationId))
    .orderBy(desc(messages.createdAt))
    .limit(limit);
  return rows.reverse();
}

export async function pageMessages(input: {
  userId: string;
  characterId: string;
  before: Date | null;
  limit: number;
}) {
  const db = getDb();
  const conversation = await db
    .select()
    .from(conversations)
    .where(
      and(
        eq(conversations.userId, input.userId),
        eq(conversations.characterId, input.characterId),
      ),
    )
    .limit(1);
  const found = conversation[0];
  if (!found) return [];
  const rows = await db
    .select()
    .from(messages)
    .where(
      and(
        eq(messages.conversationId, found.id),
        input.before ? lt(messages.createdAt, input.before) : undefined,
      ),
    )
    .orderBy(desc(messages.createdAt))
    .limit(input.limit);
  return rows.reverse();
}

export async function insertMessage(values: typeof messages.$inferInsert) {
  const rows = await getDb().insert(messages).values(values).returning();
  const row = rows[0];
  if (!row) throw new Error("message was not saved");
  return row;
}

export async function contextFor(input: {
  userId: string;
  characterId: CharacterId;
  mode: ChatMode;
  conversationId: string;
  summary: string | null;
  modeData?: string | null;
  vars?: Record<string, string | undefined>;
}) {
  const db = getDb();
  const profileRows = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, input.userId))
    .limit(1);
  const profile = profileRows[0];
  const memory = await db
    .select()
    .from(userMemory)
    .where(eq(userMemory.userId, input.userId));
  const history = await recentMessages(input.conversationId);
  const locale = locales.has(profile?.locale as Locale)
    ? (profile?.locale as Locale)
    : "pt-BR";
  const gender = genders.has(profile?.gender as Gender)
    ? (profile?.gender as Gender)
    : "unspecified";

  const dialog = history.filter((row) => row.role === "user" || row.role === "assistant");
  // Классификатору кризиса хватает последних реплик перед текущим сообщением.
  const recent = dialog
    .slice(-5, -1)
    .map((row) => `${row.role}: ${row.content}`)
    .join("\n");

  const modeData =
    input.modeData ??
    (input.mode === "dream" ? await pastDreamsModeData(input.userId) : null);

  const built = buildChatContext({
    characterId: input.characterId,
    mode: input.mode,
    locale,
    user: {
      name: profile?.displayName?.trim() || "você",
      gender,
      sign: sunSign(profile?.birthDate),
    },
    memory: memory.map((fact) => ({ key: fact.key, value: fact.value })),
    summary: input.summary,
    modeData,
    vars: input.vars,
    history: dialog.map((row) => ({
      role: row.role as "user" | "assistant",
      content: row.content,
      emotion: row.emotion,
    })),
    now: new Date(),
  });
  return { ...built, locale, recent };
}
