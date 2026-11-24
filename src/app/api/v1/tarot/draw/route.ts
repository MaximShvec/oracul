import { NextResponse } from "next/server";
import { errorJson, parseBody } from "@/lib/api/http";
import { withAuth } from "@/lib/api/with-auth";
import { logger } from "@/lib/log";
import { drawRequestSchema } from "@/lib/shared/tarot";
import { createReading } from "@/lib/tarot/readings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = withAuth(async ({ request, user }) => {
  const parsed = await parseBody(request, drawRequestSchema);
  if (!parsed.ok) return parsed.response;
  const question = parsed.data.question?.trim() || null;
  try {
    const reading = await createReading({
      userId: user.id,
      spread: parsed.data.spread,
      question,
    });
    return NextResponse.json(reading);
  } catch (error) {
    logger.error(
      { err: error instanceof Error ? error.name : "error" },
      "tarot draw failed",
    );
    return errorJson("draw_failed", "The cards did not come out.", 500);
  }
});
