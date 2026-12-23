import { randomBytes, randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import postgres from "postgres";

// Адрес сервера Postgres для интеграционных тестов. Без него такие тесты пропускаются.
export const testDatabaseUrl = process.env.TEST_DATABASE_URL;

/** Временная база со всеми миграциями. auth.users и роли Supabase — заглушки. */
export async function createTestDatabase(serverUrl: string) {
  const base = new URL(serverUrl);
  if (!["localhost", "127.0.0.1"].includes(base.hostname)) {
    throw new Error("TEST_DATABASE_URL must point to localhost.");
  }
  const name = `oracul_test_${randomBytes(4).toString("hex")}`;
  const admin = postgres(serverUrl, { max: 1, onnotice: () => {} });
  await admin.unsafe(`create database ${name}`);
  base.pathname = `/${name}`;
  const url = base.toString();
  const sql = postgres(url, { max: 1, onnotice: () => {} });
  await sql.unsafe(`
    do $$ begin create role anon; exception when duplicate_object then null; end $$;
    do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql as 'select null::uuid';
  `);
  const dir = path.join(process.cwd(), "drizzle");
  for (const file of readdirSync(dir)
    .filter((item) => item.endsWith(".sql"))
    .sort()) {
    await sql.unsafe(readFileSync(path.join(dir, file), "utf8"));
  }
  return {
    url,
    sql,
    async createUser(timezone = "America/Sao_Paulo"): Promise<string> {
      const id = randomUUID();
      await sql`insert into auth.users (id) values (${id})`;
      await sql`update profiles set timezone = ${timezone} where id = ${id}`;
      return id;
    },
    async drop() {
      await sql.end();
      await admin.unsafe(`drop database ${name} with (force)`);
      await admin.end();
    },
  };
}
