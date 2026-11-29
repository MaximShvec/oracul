import { NextResponse } from "next/server";
import { getClientEnv } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Принимает оба вида ссылки Supabase: PKCE (`code`) и `token_hash` (работает и в другом браузере). */
export async function GET(request: Request) {
  const base = getClientEnv().NEXT_PUBLIC_APP_URL;
  const params = new URL(request.url).searchParams;
  const code = params.get("code");
  const tokenHash = params.get("token_hash");
  const failed = NextResponse.redirect(new URL("/admin/login?error=link", base));
  if (!code && !tokenHash) return failed;

  const supabase = await createSupabaseServerClient();
  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : await supabase.auth.verifyOtp({ token_hash: tokenHash as string, type: "email" });
  if (error) return failed;
  return NextResponse.redirect(new URL("/admin", base));
}
