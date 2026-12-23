import {
  accountFailure,
  allowEmailSend,
  methodEnabled,
  supabaseFailure,
} from "@/lib/account/server";
import { errorJson, parseBody } from "@/lib/api/http";
import { emailStartSchema } from "@/lib/shared/account";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Отправляет письмо с кодом. link — на новую почту анонимного аккаунта, login — на известную. */
export async function POST(request: Request) {
  if (!methodEnabled("email")) return errorJson("not_found", "Not available.", 404);
  const body = await parseBody(request, emailStartSchema);
  if (!body.ok) return accountFailure("bad_email");
  const { intent, email } = body.data;

  const supabase = await createSupabaseServerClient();
  if (intent === "link") {
    const { data } = await supabase.auth.getUser();
    if (!data.user) return errorJson("unauthorized", "Sign in required.", 401);
    if (!data.user.is_anonymous) {
      return errorJson("already_saved", "The account is already saved.", 409);
    }
  }
  if (!allowEmailSend(request, email)) return accountFailure("too_many");

  const { error } =
    intent === "link"
      ? await supabase.auth.updateUser({ email })
      : await supabase.auth.signInWithOtp({
          email,
          options: { shouldCreateUser: false },
        });
  if (error) return supabaseFailure(error, `email-${intent}`);
  return new Response(null, { status: 204 });
}
