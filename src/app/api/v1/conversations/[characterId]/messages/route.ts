import { NextResponse } from "next/server";
import { errorJson } from "@/lib/api/http";
import { withAuth } from "@/lib/api/with-auth";
import { pageMessages } from "@/lib/chat/store";
import { characterIds } from "@/lib/shared/profile";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ characterId: string }> },
) {
  const { characterId } = await context.params;
  return withAuth(async ({ request: authed, user }) => {
    if (!characterIds.includes(characterId as (typeof characterIds)[number])) {
      return errorJson("invalid_character", "Unknown character.", 400);
    }
    const url = new URL(authed.url);
    const beforeRaw = url.searchParams.get("before");
    const before = beforeRaw ? new Date(beforeRaw) : null;
    if (before && Number.isNaN(before.getTime())) {
      return errorJson("invalid_cursor", "The cursor is not a date.", 400);
    }
    const limit = Math.min(
      Math.max(Number(url.searchParams.get("limit") ?? 30) || 30, 1),
      50,
    );
    const rows = await pageMessages({ userId: user.id, characterId, before, limit });
    return NextResponse.json({
      messages: rows.map((row) => ({
        id: row.id,
        role: row.role,
        content: row.content,
        mode: row.mode,
        emotion: row.emotion,
        createdAt: row.createdAt.toISOString(),
      })),
    });
  })(request);
}
