import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { errorJson } from "@/lib/api/http";
import { withAuth } from "@/lib/api/with-auth";
import { getDb } from "@/lib/db";
import { userMemory } from "@/lib/db/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return errorJson("invalid_id", "Unknown memory.", 400);
  }
  return withAuth(async ({ user }) => {
    const removed = await getDb()
      .delete(userMemory)
      .where(and(eq(userMemory.id, id), eq(userMemory.userId, user.id)))
      .returning({ id: userMemory.id });
    if (!removed[0]) return errorJson("not_found", "Unknown memory.", 404);
    return NextResponse.json({ ok: true });
  })(request);
}
