import { ImageResponse } from "next/og";
import { clientIp } from "@/lib/api/ip";
import { errorJson } from "@/lib/api/http";
import { loadProfile } from "@/lib/api/profile";
import { rateLimiter } from "@/lib/api/rate-limit";
import { withAuth } from "@/lib/api/with-auth";
import { logger } from "@/lib/log";
import { cardFonts, compressCard } from "@/lib/share/assets";
import { buildShareCard } from "@/lib/share/build";
import { CARD_HEIGHT, CARD_WIDTH, ShareCard } from "@/lib/share/card";
import { shareTypes, type ShareType } from "@/lib/share/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const UUID = /^[0-9a-f-]{36}$/i;

function isShareType(value: string): value is ShareType {
  return (shareTypes as readonly string[]).includes(value);
}

export async function GET(
  request: Request,
  context: { params: Promise<{ type: string; id: string }> },
) {
  const { type, id } = await context.params;
  if (!isShareType(type)) return errorJson("invalid_type", "Unknown card type.", 400);
  // У карты и послания дня своей записи нет: id — просто метка («chart», «today»).
  if ((type === "tarot" || type === "compat") && !UUID.test(id))
    return errorJson("invalid_id", "Unknown card.", 400);

  return withAuth(async ({ user }) => {
    const decision = rateLimiter.take(`share:${clientIp(request)}`, 20, 60_000);
    if (!decision.ok)
      return errorJson("rate_limited", "Too many cards. Try again shortly.", 429);

    const quote = new URL(request.url).searchParams.get("q")?.slice(0, 1200) ?? null;
    try {
      const profile = await loadProfile(user.id);
      const card = await buildShareCard({ type, id, userId: user.id, profile, quote });
      if (!card) return errorJson("not_found", "Nothing to share yet.", 404);
      const fonts = await cardFonts();
      const image = new ImageResponse(<ShareCard {...card} />, {
        width: CARD_WIDTH,
        height: CARD_HEIGHT,
        fonts,
      });
      const jpeg = await compressCard(await image.arrayBuffer());
      return new Response(new Uint8Array(jpeg), {
        headers: {
          "Content-Type": "image/jpeg",
          "Content-Length": String(jpeg.length),
          "Cache-Control": "private, max-age=300",
        },
      });
    } catch (error) {
      logger.error(
        { err: error instanceof Error ? error.name : "error", type },
        "share card failed",
      );
      return errorJson("share_failed", "The card could not be created.", 500);
    }
  })(request);
}
