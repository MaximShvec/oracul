import { NextResponse } from "next/server";
import { errorJson } from "@/lib/api/http";
import { getServerEnv } from "@/lib/env.server";
import type { AccountView } from "@/lib/shared/account";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return errorJson("unauthorized", "Sign in required.", 401);
  const saved = !data.user.is_anonymous;
  const view: AccountView = {
    methods: getServerEnv().ACCOUNT_METHODS,
    saved,
    email: saved ? (data.user.email ?? null) : null,
  };
  return NextResponse.json(view);
}
