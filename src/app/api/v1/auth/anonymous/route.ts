import { NextResponse } from "next/server";
import { allowAnonymousAccount, releaseAnonymousAccount } from "@/lib/billing/budget";
import { clientIp } from "@/lib/api/ip";
import { errorJson } from "@/lib/api/http";
import { rateLimiter } from "@/lib/api/rate-limit";
import { logger } from "@/lib/log";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const WINDOW_MS = 60_000;
const LIMIT = 30;

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const existing = await supabase.auth.getUser();
  if (existing.data.user) {
    return NextResponse.json({
      user: {
        id: existing.data.user.id,
        isAnonymous: Boolean(existing.data.user.is_anonymous),
      },
    });
  }

  const ip = clientIp(request);
  const decision = rateLimiter.take(`auth-anonymous:${ip}`, LIMIT, WINDOW_MS);
  if (!decision.ok) {
    return errorJson("rate_limited", "Too many attempts. Try again shortly.", 429);
  }
  // Локально заголовка X-Forwarded-For нет: все входы шли бы в один IP «unknown».
  const local = process.env.NODE_ENV === "development" && ip === "unknown";
  if (!local && !allowAnonymousAccount(ip)) {
    return errorJson(
      "rate_limited",
      "Too many new accounts from this network today.",
      429,
    );
  }

  const { data, error } = await supabase.auth.signInAnonymously();
  if (error || !data.user) {
    if (!local) releaseAnonymousAccount(ip);
    logger.error({ code: error?.code, ip }, "anonymous sign-in failed");
    return errorJson("auth_failed", "Could not start a session.", 500);
  }

  return NextResponse.json({
    user: { id: data.user.id, isAnonymous: true },
  });
}
