import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  numeric,
  pgPolicy,
  pgTable,
  primaryKey,
  text,
  time,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
};

function selectOwn(tableName: string, match: ReturnType<typeof sql>) {
  return pgPolicy(`${tableName}_select_own`, {
    for: "select",
    to: ["anon", "authenticated"],
    using: match,
  });
}

// Запись из браузера закрыта: политик insert/update/delete нет.
// Сервер ходит роли postgres / service_role, они обходят RLS.
const reader = ["anon", "authenticated"] as const;

export const profiles = pgTable(
  "profiles",
  {
    id: uuid("id").primaryKey(),
    displayName: text("display_name"),
    gender: text("gender"),
    locale: text("locale").notNull().default("pt-BR"),
    timezone: text("timezone"),
    birthDate: date("birth_date", { mode: "string" }),
    birthTime: time("birth_time"),
    birthTimeKnown: boolean("birth_time_known").notNull().default(false),
    birthPlace: text("birth_place"),
    birthLat: doublePrecision("birth_lat"),
    birthLon: doublePrecision("birth_lon"),
    birthTz: text("birth_tz"),
    defaultCharacter: text("default_character"),
    adultConfirmedAt: timestamp("adult_confirmed_at", {
      withTimezone: true,
      mode: "date",
    }),
    termsAcceptedAt: timestamp("terms_accepted_at", { withTimezone: true, mode: "date" }),
    marketingOptIn: boolean("marketing_opt_in").notNull().default(false),
    onboardingCompleted: boolean("onboarding_completed").notNull().default(false),
    pushTime: time("push_time").notNull().default("09:00"),
    pwaInstalledAt: timestamp("pwa_installed_at", { withTimezone: true, mode: "date" }),
    ...timestamps,
  },
  (table) => [
    check(
      "profiles_gender_check",
      sql`${table.gender} in ('female', 'male', 'unspecified')`,
    ),
    selectOwn("profiles", sql`${table.id} = auth.uid()`),
  ],
).enableRLS();

export const conversations = pgTable(
  "conversations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    characterId: text("character_id").notNull(),
    summary: text("summary"),
    summaryMessageCount: integer("summary_message_count").notNull().default(0),
    ...timestamps,
  },
  (table) => [
    unique("conversations_user_character_unique").on(table.userId, table.characterId),
    selectOwn("conversations", sql`${table.userId} = auth.uid()`),
  ],
).enableRLS();

export const messages = pgTable(
  "messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    role: text("role").notNull(),
    content: text("content").notNull(),
    mode: text("mode"),
    payload: jsonb("payload"),
    emotion: text("emotion"),
    model: text("model"),
    tokensIn: integer("tokens_in"),
    tokensOut: integer("tokens_out"),
    costUsd: numeric("cost_usd", { precision: 10, scale: 6 }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("messages_conversation_created_at_idx").on(
      table.conversationId,
      table.createdAt.desc(),
    ),
    selectOwn("messages", sql`${table.userId} = auth.uid()`),
  ],
).enableRLS();

export const userMemory = pgTable(
  "user_memory",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    value: text("value").notNull(),
    priority: integer("priority").notNull().default(1),
    sourceMessageId: uuid("source_message_id").references(() => messages.id, {
      onDelete: "set null",
    }),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("user_memory_user_key_unique").on(table.userId, table.key),
    selectOwn("user_memory", sql`${table.userId} = auth.uid()`),
  ],
).enableRLS();

export const tarotReadings = pgTable(
  "tarot_readings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    messageId: uuid("message_id").references(() => messages.id, { onDelete: "set null" }),
    spread: text("spread").notNull(),
    question: text("question"),
    cards: jsonb("cards").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [selectOwn("tarot_readings", sql`${table.userId} = auth.uid()`)],
).enableRLS();

export const dreams = pgTable(
  "dreams",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    messageId: uuid("message_id").references(() => messages.id, { onDelete: "set null" }),
    text: text("text").notNull(),
    symbols: text("symbols").array().notNull().default([]),
    mood: text("mood"),
    dreamedOn: date("dreamed_on", { mode: "string" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("dreams_user_created_at_idx").on(table.userId, table.createdAt.desc()),
    selectOwn("dreams", sql`${table.userId} = auth.uid()`),
  ],
).enableRLS();

export const natalCharts = pgTable(
  "natal_charts",
  {
    userId: uuid("user_id")
      .primaryKey()
      .references(() => profiles.id, { onDelete: "cascade" }),
    inputHash: text("input_hash").notNull(),
    data: jsonb("data").notNull(),
    engineVersion: text("engine_version").notNull(),
    computedAt: timestamp("computed_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [selectOwn("natal_charts", sql`${table.userId} = auth.uid()`)],
).enableRLS();

export const natalInterpretations = pgTable(
  "natal_interpretations",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    section: text("section").notNull(),
    locale: text("locale").notNull(),
    characterId: text("character_id").notNull(),
    content: text("content").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({
      columns: [table.userId, table.section, table.locale, table.characterId],
    }),
    selectOwn("natal_interpretations", sql`${table.userId} = auth.uid()`),
  ],
).enableRLS();

export const partners = pgTable(
  "partners",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    birthDate: date("birth_date", { mode: "string" }).notNull(),
    birthTime: time("birth_time"),
    birthLat: doublePrecision("birth_lat"),
    birthLon: doublePrecision("birth_lon"),
    birthTz: text("birth_tz"),
  },
  (table) => [selectOwn("partners", sql`${table.userId} = auth.uid()`)],
).enableRLS();

// Общий кэш гороскопов, не строка пользователя: читать можно всем, писать только серверу.
export const dailyMessages = pgTable(
  "daily_messages",
  {
    date: date("date", { mode: "string" }).notNull(),
    sign: text("sign").notNull(),
    locale: text("locale").notNull(),
    content: text("content").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.date, table.sign, table.locale] }),
    pgPolicy("daily_messages_select", {
      for: "select",
      to: [...reader],
      using: sql`true`,
    }),
  ],
).enableRLS();

export const wallets = pgTable(
  "wallets",
  {
    userId: uuid("user_id")
      .primaryKey()
      .references(() => profiles.id, { onDelete: "cascade" }),
    balance: integer("balance").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check("wallets_balance_nonnegative", sql`${table.balance} >= 0`),
    selectOwn("wallets", sql`${table.userId} = auth.uid()`),
  ],
).enableRLS();

export const walletTransactions = pgTable(
  "wallet_transactions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    delta: integer("delta").notNull(),
    reason: text("reason").notNull(),
    ref: text("ref").unique(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("wallet_transactions_user_created_at_idx").on(table.userId, table.createdAt),
    selectOwn("wallet_transactions", sql`${table.userId} = auth.uid()`),
  ],
).enableRLS();

export const subscriptions = pgTable(
  "subscriptions",
  {
    userId: uuid("user_id")
      .primaryKey()
      .references(() => profiles.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(),
    plan: text("plan").notNull(),
    status: text("status").notNull(),
    currentPeriodEnd: timestamp("current_period_end", {
      withTimezone: true,
      mode: "date",
    }),
    raw: jsonb("raw"),
  },
  (table) => [selectOwn("subscriptions", sql`${table.userId} = auth.uid()`)],
).enableRLS();

export const dailyUsage = pgTable(
  "daily_usage",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    date: date("date", { mode: "string" }).notNull(),
    messages: integer("messages").notNull().default(0),
    tarot: integer("tarot").notNull().default(0),
    chart: integer("chart").notNull().default(0),
    compat: integer("compat").notNull().default(0),
    voice: integer("voice").notNull().default(0),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.date] }),
    selectOwn("daily_usage", sql`${table.userId} = auth.uid()`),
  ],
).enableRLS();

// Стоимость LLM-вызовов вне чата (карта, совместимость, послание дня, память, сны).
// Ответы чата считаются в messages.cost_usd. Только сервер: политик для браузера нет.
export const llmUsage = pgTable(
  "llm_usage",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => profiles.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    model: text("model"),
    tokensIn: integer("tokens_in"),
    tokensOut: integer("tokens_out"),
    costUsd: numeric("cost_usd", { precision: 10, scale: 6 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("llm_usage_created_at_idx").on(table.createdAt)],
).enableRLS();

export const safetyEvents = pgTable(
  "safety_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    messageId: uuid("message_id").references(() => messages.id, { onDelete: "set null" }),
    category: text("category").notNull(),
    severity: text("severity").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [selectOwn("safety_events", sql`${table.userId} = auth.uid()`)],
).enableRLS();

// Срабатывания защиты: rate limit и дневной бюджет LLM. Только сервер, политик для браузера нет.
export const limitEvents = pgTable(
  "limit_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => profiles.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("limit_events_created_at_idx").on(table.createdAt)],
).enableRLS();

export const pushSubscriptions = pgTable(
  "push_subscriptions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    endpoint: text("endpoint").notNull().unique(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [selectOwn("push_subscriptions", sql`${table.userId} = auth.uid()`)],
).enableRLS();
