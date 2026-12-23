import "server-only";
import { parseServerEnv, type ServerEnv } from "@/lib/env";

// Own module: importing `server-only` here keeps `@/lib/env` usable from client components.

let serverEnv: ServerEnv | undefined;

export function getServerEnv(): ServerEnv {
  serverEnv ??= parseServerEnv({
    DEEPSEEK_API_KEY: process.env.DEEPSEEK_API_KEY,
    OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY,
    DATABASE_URL: process.env.DATABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    CRON_SECRET: process.env.CRON_SECRET,
    GEONAMES_USERNAME: process.env.GEONAMES_USERNAME,
    ADMIN_EMAILS: process.env.ADMIN_EMAILS,
    LIMITS_ENABLED: process.env.LIMITS_ENABLED,
    VELAS_DAILY: process.env.VELAS_DAILY,
    LIMITS_ALLOWLIST: process.env.LIMITS_ALLOWLIST,
    ACCOUNT_METHODS: process.env.ACCOUNT_METHODS,
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
    LLM_DAILY_BUDGET_USD: process.env.LLM_DAILY_BUDGET_USD,
    CHAT_RATE_PER_MINUTE: process.env.CHAT_RATE_PER_MINUTE,
    CHAT_RATE_PER_DAY: process.env.CHAT_RATE_PER_DAY,
  });
  return serverEnv;
}
