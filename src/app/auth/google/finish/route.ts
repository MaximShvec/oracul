import { accountError } from "@/lib/account/errors";
import { backToApp, googleOutcome, takeGoogleFlow } from "@/lib/account/google";
import { logger } from "@/lib/log";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { flow, token } = await takeGoogleFlow();
  const next = flow?.next ?? "/chat";
  // Человек сам закрыл окно Google: это не ошибка.
  if (new URL(request.url).searchParams.has("cancelled")) return backToApp(next, null);
  if (!flow || !token) return backToApp(next, "failed");

  const supabase = await createSupabaseServerClient();
  const credentials = { provider: "google", token, nonce: flow.nonce };
  const { data, error } =
    flow.intent === "link"
      ? await supabase.auth.linkIdentity(credentials)
      : await supabase.auth.signInWithIdToken(credentials);
  if (error || !data.user) {
    const reason = accountError(error?.code);
    if (reason === "exists") return backToApp(next, "exists");
    logger.error({ code: error?.code, intent: flow.intent }, "google token was refused");
    return backToApp(next, "failed");
  }
  return backToApp(next, await googleOutcome(flow.intent, data.user.id));
}
