import { NextResponse } from "next/server";
import { accountFailure, methodEnabled, supabaseFailure } from "@/lib/account/server";
import { errorJson, parseBody } from "@/lib/api/http";
import { getClientEnv } from "@/lib/env";
import { googleStartSchema } from "@/lib/shared/account";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Отдаёт адрес страницы Google. Проверочный код PKCE остаётся в cookie этого браузера. */
export async function POST(request: Request) {
  if (!methodEnabled("google")) return errorJson("not_found", "Not available.", 404);
  const body = await parseBody(request, googleStartSchema);
  if (!body.ok) return body.response;
  const { intent, next } = body.data;

  const supabase = await createSupabaseServerClient();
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

  if (intent === "link") {
    const { data } = await supabase.auth.getUser();
    if (!data.user) return errorJson("unauthorized", "Sign in required.", 401);
    if (!data.user.is_anonymous) {
      return errorJson("already_saved", "The account is already saved.", 409);
    }
  }
  const { data, error } =
    intent === "link"
      ? await supabase.auth.linkIdentity(credentials)
      : await supabase.auth.signInWithOAuth(credentials);
  if (error) return supabaseFailure(error, `google-${intent}`);
  if (!data.url) return accountFailure("failed");
  return NextResponse.json({ url: data.url });
}
