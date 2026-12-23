import { NextResponse } from "next/server";
import { startGoogleFlow } from "@/lib/account/google";
import { accountFailure, methodEnabled, supabaseFailure } from "@/lib/account/server";
import { errorJson, parseBody } from "@/lib/api/http";
import { getClientEnv } from "@/lib/env";
import { getServerEnv } from "@/lib/env.server";
import { googleStartSchema } from "@/lib/shared/account";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Отдаёт адрес страницы Google. Проверочный код остаётся в cookie этого браузера. */
export async function POST(request: Request) {
  if (!methodEnabled("google")) return errorJson("not_found", "Not available.", 404);
  const body = await parseBody(request, googleStartSchema);
  if (!body.ok) return body.response;
  const { intent, next } = body.data;

  const supabase = await createSupabaseServerClient();

  if (intent === "link") {
    const { data } = await supabase.auth.getUser();
    if (!data.user) return errorJson("unauthorized", "Sign in required.", 401);
    if (!data.user.is_anonymous) {
      return errorJson("already_saved", "The account is already saved.", 409);
    }
  }

  const clientId = getServerEnv().GOOGLE_CLIENT_ID;
  if (clientId) {
    return NextResponse.json({ url: await startGoogleFlow(clientId, intent, next) });
  }

  const callback = new URL("/auth/callback", getClientEnv().NEXT_PUBLIC_APP_URL);
  callback.searchParams.set("intent", intent);
  callback.searchParams.set("next", next);
  const credentials = {
    provider: "google" as const,
    options: {
      redirectTo: callback.toString(),
      queryParams: { prompt: "select_account" },
      skipBrowserRedirect: true,
    },
  };
  const { data, error } =
    intent === "link"
      ? await supabase.auth.linkIdentity(credentials)
      : await supabase.auth.signInWithOAuth(credentials);
  if (error) return supabaseFailure(error, `google-${intent}`);
  if (!data.url) return accountFailure("failed");
  return NextResponse.json({ url: data.url });
}
