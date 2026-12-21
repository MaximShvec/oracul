import { NextResponse } from "next/server";
import { clientIp } from "@/lib/api/ip";
import { errorJson } from "@/lib/api/http";
import { rateLimiter } from "@/lib/api/rate-limit";
import { withAuth } from "@/lib/api/with-auth";
import { GeoNotConfiguredError, searchPlaces } from "@/lib/geo/search";
import { logger } from "@/lib/log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = withAuth(async ({ request }) => {
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (query.length < 2) {
    return NextResponse.json([]);
  }

  const decision = rateLimiter.take(`geo:${clientIp(request)}`, 60, 60_000);
  if (!decision.ok) {
    return errorJson("rate_limited", "Too many place searches. Try again shortly.", 429);
  }

  try {
    return NextResponse.json(await searchPlaces(query));
  } catch (error) {
    if (error instanceof GeoNotConfiguredError) {
      return errorJson("geo_unavailable", "Place search is not configured.", 503);
    }
    // Текст ошибки GeoNames или сети, без запроса пользователя.
    logger.error(
      { err: error instanceof Error ? `${error.name}: ${error.message}` : "error" },
      "place search failed",
    );
    return errorJson("geo_failed", "Place search failed.", 502);
  }
});
