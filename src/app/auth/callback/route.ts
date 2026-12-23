import { NextResponse } from "next/server";
import { accountError } from "@/lib/account/errors";
import { rewardSavedAccount } from "@/lib/account/server";
import { loadProfile } from "@/lib/api/profile";
import { getClientEnv } from "@/lib/env";
import { logger } from "@/lib/log";
import { accountReturnPath, type AccountOutcome } from "@/lib/shared/account";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Возврат от Google. Принимает только PKCE-код: он действует лишь в браузере, который начал вход,
 * поэтому чужая ссылка не может незаметно посадить человека в чужой аккаунт.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const next = accountReturnPath(params.get("next"));
  const back = (outcome: AccountOutcome | null) => {
    const url = new URL(next, getClientEnv().NEXT_PUBLIC_APP_URL);
    if (outcome) url.searchParams.set("account", outcome);
    return NextResponse.redirect(url);
  };

  const refused = params.get("error_code") ?? params.get("error");
  // Человек сам закрыл окно Google: это не ошибка.
  if (refused === "access_denied") return back(null);
  const code = params.get("code");
  if (refused || !code) {
    const reason = accountError(refused);
    if (reason === "exists") return back("exists");
    logger.error({ code: refused }, "google sign-in returned an error");
    return back("failed");
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) {
    logger.error({ code: error?.code }, "google code exchange failed");
    return back("failed");
  }
  if (params.get("intent") === "link") {
    await rewardSavedAccount(data.user.id);
    return back("saved");
  }
  const profile = await loadProfile(data.user.id);
  return back(profile?.onboardingCompleted ? "welcome" : "fresh");
}
