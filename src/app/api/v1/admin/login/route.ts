import { NextResponse } from "next/server";
import { clientIp } from "@/lib/api/ip";
import { rateLimiter } from "@/lib/api/rate-limit";
import { isAdminEmail } from "@/lib/admin/auth";
import { getClientEnv } from "@/lib/env";
import { logger } from "@/lib/log";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function back(request: Request, query: string): NextResponse {
  // 303: после POST браузер должен открыть страницу GET-ом.
  return NextResponse.redirect(
    new URL(`/admin/login?${query}`, getClientEnv().NEXT_PUBLIC_APP_URL || request.url),
    303,
  );
}

/** Magic link только для адресов из ADMIN_EMAILS; остальным отвечаем так же, письмо не уходит. */
export async function POST(request: Request) {
  const decision = rateLimiter.take(`admin-login:${clientIp(request)}`, 5, 15 * 60_000);
  if (!decision.ok) return back(request, "error=rate");

  const form = await request.formData().catch(() => null);
  const email = String(form?.get("email") ?? "")
    .trim()
    .toLowerCase()
    .slice(0, 200);
  if (!email.includes("@")) return back(request, "error=email");

  if (isAdminEmail(email)) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: new URL(
          "/admin/callback",
          getClientEnv().NEXT_PUBLIC_APP_URL,
        ).toString(),
      },
    });
    if (error) {
      logger.error({ code: error.code }, "admin magic link failed");
      return back(request, "error=send");
    }
  }
  return back(request, "sent=1");
}
