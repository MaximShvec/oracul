import { NextResponse } from "next/server";
import { errorJson, parseBody } from "@/lib/api/http";
import { withAuth } from "@/lib/api/with-auth";
import { billing, refusalStatus } from "@/lib/billing";
import { logger } from "@/lib/log";
import { drawRequestSchema } from "@/lib/shared/tarot";
import { tarotCosts } from "@/lib/shared/velas";
import { createReading } from "@/lib/tarot/readings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = withAuth(async ({ request, user }) => {
  const parsed = await parseBody(request, drawRequestSchema);
  if (!parsed.ok) return parsed.response;
  const question = parsed.data.question?.trim() || null;
  // Velas спишет толкование, но карты без него бессмысленны, поэтому проверяем до расклада.
  const decision = await billing.hasFunds(user.id, {
    cost: tarotCosts[parsed.data.spread],
  });
  if (!decision.ok) {
    return errorJson(decision.code, decision.message, refusalStatus(decision.code));
  }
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
