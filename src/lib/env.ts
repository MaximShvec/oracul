import { z } from "zod";
import { accountMethods } from "@/lib/shared/account";

type EnvSource = Record<string, string | undefined>;

function blankToUndefined(value: string | undefined): string | undefined {
  if (value === undefined || value === "") {
    return undefined;
  }
  return value;
}

export const serverEnvSchema = z.object({
  // Required by every route that touches the database.
  DATABASE_URL: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  // Optional here: a missing key must not break unrelated routes (e.g. /api/v1/me).
  // The code that needs one checks it on use and fails with a clear error.
  DEEPSEEK_API_KEY: z.string().min(1).optional(),
  OPENROUTER_API_KEY: z.string().min(1).optional(),
  CRON_SECRET: z.string().min(1).optional(),
  GEONAMES_USERNAME: z.string().min(1).optional(),
  ADMIN_EMAILS: z.string().optional(),
  LIMITS_ENABLED: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
  // Сколько velas бывает на счету в начале дня (FR-10.3).
  VELAS_DAILY: z.coerce.number().int().positive().default(15),
  // User id через запятую: для них лимитов нет.
  LIMITS_ALLOWLIST: z
    .string()
    .default("")
    .transform((value) =>
      value
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean),
    ),
  // Какие способы сохранить аккаунт показывать: google, email. Пусто — ни одного.
  ACCOUNT_METHODS: z
    .string()
    .default("")
    .transform((value) => {
      const listed = value.split(",").map((method) => method.trim());
      return accountMethods.filter((method) => listed.includes(method));
    }),
  // Client ID из Google Cloud (не секрет). Пусто — вход идёт через адрес Supabase.
  GOOGLE_CLIENT_ID: z.string().min(1).optional(),
  LLM_DAILY_BUDGET_USD: z.coerce.number().positive().default(5),
  CHAT_RATE_PER_MINUTE: z.coerce.number().int().positive().default(10),
  CHAT_RATE_PER_DAY: z.coerce.number().int().positive().default(300),
});

export const clientEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  NEXT_PUBLIC_ASSETS_URL: z.url(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;
export type ClientEnv = z.infer<typeof clientEnvSchema>;

export function parseServerEnv(source: EnvSource): ServerEnv {
  return serverEnvSchema.parse({
    DEEPSEEK_API_KEY: blankToUndefined(source.DEEPSEEK_API_KEY),
    OPENROUTER_API_KEY: blankToUndefined(source.OPENROUTER_API_KEY),
    DATABASE_URL: blankToUndefined(source.DATABASE_URL),
    SUPABASE_SERVICE_ROLE_KEY: blankToUndefined(source.SUPABASE_SERVICE_ROLE_KEY),
    CRON_SECRET: blankToUndefined(source.CRON_SECRET),
    GEONAMES_USERNAME: blankToUndefined(source.GEONAMES_USERNAME),
    ADMIN_EMAILS: blankToUndefined(source.ADMIN_EMAILS),
    LIMITS_ENABLED: blankToUndefined(source.LIMITS_ENABLED),
    VELAS_DAILY: blankToUndefined(source.VELAS_DAILY),
    LIMITS_ALLOWLIST: blankToUndefined(source.LIMITS_ALLOWLIST),
    ACCOUNT_METHODS: blankToUndefined(source.ACCOUNT_METHODS),
    GOOGLE_CLIENT_ID: blankToUndefined(source.GOOGLE_CLIENT_ID),
    LLM_DAILY_BUDGET_USD: blankToUndefined(source.LLM_DAILY_BUDGET_USD),
    CHAT_RATE_PER_MINUTE: blankToUndefined(source.CHAT_RATE_PER_MINUTE),
    CHAT_RATE_PER_DAY: blankToUndefined(source.CHAT_RATE_PER_DAY),
  });
}

export function parseClientEnv(source: EnvSource): ClientEnv {
  return clientEnvSchema.parse({
    NEXT_PUBLIC_APP_URL: blankToUndefined(source.NEXT_PUBLIC_APP_URL),
    NEXT_PUBLIC_SUPABASE_URL: blankToUndefined(source.NEXT_PUBLIC_SUPABASE_URL),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: blankToUndefined(source.NEXT_PUBLIC_SUPABASE_ANON_KEY),
    NEXT_PUBLIC_ASSETS_URL: blankToUndefined(source.NEXT_PUBLIC_ASSETS_URL),
  });
}

let clientEnv: ClientEnv | undefined;

// Direct `process.env.NEXT_PUBLIC_*` reads so Next can inline them into the client bundle.
export function getClientEnv(): ClientEnv {
  clientEnv ??= clientEnvSchema.parse({
    NEXT_PUBLIC_APP_URL: blankToUndefined(process.env.NEXT_PUBLIC_APP_URL),
    NEXT_PUBLIC_SUPABASE_URL: blankToUndefined(process.env.NEXT_PUBLIC_SUPABASE_URL),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: blankToUndefined(
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    ),
    NEXT_PUBLIC_ASSETS_URL: blankToUndefined(process.env.NEXT_PUBLIC_ASSETS_URL),
  });
  return clientEnv;
}
