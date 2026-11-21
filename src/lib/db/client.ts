import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { getServerEnv } from "@/lib/env.server";
import * as schema from "./schema";

type Sql = ReturnType<typeof postgres>;

const globalForDb = globalThis as unknown as { oraculSql?: Sql };

export function getDb() {
  // Один процесс Next.js. prepare: false — пулер Supabase (PgBouncer) рвёт prepared statements.
  const sql =
    globalForDb.oraculSql ??
    postgres(getServerEnv().DATABASE_URL, {
      max: 3,
      prepare: false,
    });
  globalForDb.oraculSql = sql;
  return drizzle(sql, { schema });
}
