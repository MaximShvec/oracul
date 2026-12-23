import { expect, it } from "vitest";
import { getServerEnv } from "./env.server";
import { parseClientEnv, parseServerEnv } from "./env";

const serverFixture = {
  DEEPSEEK_API_KEY: "deepseek",
  OPENROUTER_API_KEY: "openrouter",
  DATABASE_URL: "postgresql://localhost/oracul",
  SUPABASE_SERVICE_ROLE_KEY: "service-role",
  CRON_SECRET: "cron",
  GEONAMES_USERNAME: "oracul",
};

it("applies server defaults and coerces flags", () => {
  const env = parseServerEnv(serverFixture);
  expect(env.LIMITS_ENABLED).toBe(false);
  expect(env.LLM_DAILY_BUDGET_USD).toBe(5);
  expect(env.VELAS_DAILY).toBe(15);
  expect(env.LIMITS_ALLOWLIST).toEqual([]);
  expect(env.DEEPSEEK_API_KEY).toBe("deepseek");
});

it("reads explicit server overrides", () => {
  const env = parseServerEnv({
    ...serverFixture,
    LIMITS_ENABLED: "true",
    LLM_DAILY_BUDGET_USD: "12.5",
    VELAS_DAILY: "20",
    LIMITS_ALLOWLIST: " a, b ,",
  });
  expect(env.VELAS_DAILY).toBe(20);
  expect(env.LIMITS_ALLOWLIST).toEqual(["a", "b"]);
  expect(env.LIMITS_ENABLED).toBe(true);
  expect(env.LLM_DAILY_BUDGET_USD).toBe(12.5);
});

it("rejects a missing database secret", () => {
  expect(() => parseServerEnv({ ...serverFixture, DATABASE_URL: "" })).toThrow();
  expect(() => parseServerEnv({ ...serverFixture, SUPABASE_SERVICE_ROLE_KEY: "" })).toThrow();
});

it("does not require LLM, cron or GeoNames keys", () => {
  const env = parseServerEnv({
    DATABASE_URL: serverFixture.DATABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: serverFixture.SUPABASE_SERVICE_ROLE_KEY,
  });
  expect(env.DEEPSEEK_API_KEY).toBeUndefined();
  expect(env.GEONAMES_USERNAME).toBeUndefined();
});

it("parses the public env", () => {
  const env = parseClientEnv({
    NEXT_PUBLIC_APP_URL: "http://localhost:3000",
    NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon",
    NEXT_PUBLIC_ASSETS_URL: "https://assets.example",
  });
  expect(env.NEXT_PUBLIC_APP_URL).toBe("http://localhost:3000");
});

it("loads server env through the server-only module", () => {
  const previous = {
    DEEPSEEK_API_KEY: process.env.DEEPSEEK_API_KEY,
    OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY,
    DATABASE_URL: process.env.DATABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    CRON_SECRET: process.env.CRON_SECRET,
    GEONAMES_USERNAME: process.env.GEONAMES_USERNAME,
    LIMITS_ENABLED: process.env.LIMITS_ENABLED,
    LLM_DAILY_BUDGET_USD: process.env.LLM_DAILY_BUDGET_USD,
  };

  Object.assign(process.env, serverFixture);
  delete process.env.LIMITS_ENABLED;
  delete process.env.LLM_DAILY_BUDGET_USD;

  try {
    expect(getServerEnv().GEONAMES_USERNAME).toBe("oracul");
    expect(getServerEnv().LIMITS_ENABLED).toBe(false);
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
});
