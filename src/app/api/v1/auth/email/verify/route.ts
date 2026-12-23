import {
  accountFailure,
  allowCodeAttempt,
  methodEnabled,
  rewardSavedAccount,
  supabaseFailure,
} from "@/lib/account/server";
import { errorJson, parseBody } from "@/lib/api/http";
import { emailVerifySchema } from "@/lib/shared/account";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Код вместо ссылки: на iPhone ссылка из письма открылась бы в Safari, а не в установленной PWA. */
export async function POST(request: Request) {
  if (!methodEnabled("email")) return errorJson("not_found", "Not available.", 404);
  const body = await parseBody(request, emailVerifySchema);
  if (!body.ok) return accountFailure("bad_code");
  const { intent, email, code } = body.data;
  if (!allowCodeAttempt(email)) return accountFailure("too_many");

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.verifyOtp({
    email,
    token: code,
    type: intent === "link" ? "email_change" : "email",
  });
  if (error) return supabaseFailure(error, `verify-${intent}`);
  if (!data.user) return accountFailure("failed");
  if (intent === "link") await rewardSavedAccount(data.user.id);
  return new Response(null, { status: 204 });
}
