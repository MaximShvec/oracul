import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { withAuth } from "@/lib/api/with-auth";
import { getDb } from "@/lib/db";
import { userMemory } from "@/lib/db/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = withAuth(async ({ user }) => {
  const rows = await getDb()
    .select()
    .from(userMemory)
    .where(eq(userMemory.userId, user.id));
  return NextResponse.json({
    facts: rows.map((row) => ({
      id: row.id,
      key: row.key,
      value: row.value,
      priority: row.priority,
    })),
  });
});

export const DELETE = withAuth(async ({ user }) => {
  await getDb().delete(userMemory).where(eq(userMemory.userId, user.id));
  return NextResponse.json({ ok: true });
});
