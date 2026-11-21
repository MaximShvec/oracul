import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";

const drizzleDir = path.join(process.cwd(), "drizzle");

function migrationSql(): string {
  return readdirSync(drizzleDir)
    .filter((name) => name.endsWith(".sql"))
    .sort()
    .map((name) => readFileSync(path.join(drizzleDir, name), "utf8"))
    .join("\n");
}

it("enables owner-only reads and creates a profile with the auth user", () => {
  const sql = migrationSql();
  expect(sql).toContain('ALTER TABLE "profiles" ENABLE ROW LEVEL SECURITY');
  expect(sql).toContain('CREATE POLICY "profiles_select_own"');
  expect(sql).not.toContain("FOR INSERT");
  expect(sql).not.toContain("FOR UPDATE");
  expect(sql).not.toContain("FOR DELETE");
  expect(sql).toContain('REFERENCES auth.users("id") ON DELETE cascade');
  expect(sql).toContain("FUNCTION public.handle_new_user()");
  expect(sql).toContain("INSERT INTO public.wallets (user_id, balance)");
  expect(sql).toContain('"onboarding_completed" boolean DEFAULT false NOT NULL');
  expect(sql).toContain('CREATE INDEX "messages_conversation_created_at_idx"');
  expect(sql).toContain("conversations_user_character_unique");
  expect(sql).toContain('CREATE INDEX "dreams_user_created_at_idx"');
  expect(sql).toContain('CREATE INDEX "wallet_transactions_user_created_at_idx"');
});
