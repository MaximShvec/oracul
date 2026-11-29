import { NextResponse } from "next/server";
import { errorJson, parseBody } from "@/lib/api/http";
import { loadProfile, updateProfile } from "@/lib/api/profile";
import { withAuth } from "@/lib/api/with-auth";
import { logger } from "@/lib/log";
import { onboardingGaps, patchMeSchema } from "@/lib/shared";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = withAuth(async ({ user }) => {
  const profile = await loadProfile(user.id);
  if (!profile) {
    return errorJson("not_found", "Profile not found.", 404);
  }
  return NextResponse.json({ user, profile });
});

export const PATCH = withAuth(async ({ request, user }) => {
  const body = await parseBody(request, patchMeSchema);
  if (!body.ok) {
    return body.response;
  }
  if (body.data.onboardingCompleted) {
    const current = await loadProfile(user.id);
    if (!current) {
      return errorJson("not_found", "Profile not found.", 404);
    }
    const gaps = onboardingGaps({
      displayName: body.data.displayName ?? current.displayName,
      gender: body.data.gender ?? current.gender,
      defaultCharacter: body.data.defaultCharacter ?? current.defaultCharacter,
      birthDate: body.data.birthDate ?? current.birthDate,
      adultConfirmed: body.data.adultConfirmed === true || current.adultConfirmedAt !== null,
      termsAccepted: body.data.termsAccepted === true || current.termsAcceptedAt !== null,
    });
    if (gaps.length > 0) {
      return errorJson(
        "onboarding_incomplete",
        `Onboarding is missing: ${gaps.join(", ")}.`,
        422,
      );
    }
  }
  const profile = await updateProfile(user.id, body.data);
  if (!profile) {
    return errorJson("not_found", "Profile not found.", 404);
  }
  return NextResponse.json({ user, profile });
});

export const DELETE = withAuth(async ({ user }) => {
  const admin = createSupabaseAdminClient();
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    logger.error({ code: error.code, userId: user.id }, "account deletion failed");
    return errorJson("delete_failed", "Could not delete the account.", 500);
  }
  // Пользователя уже нет; локальный выход стирает cookie сессии в браузере.
  try {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut({ scope: "local" });
  } catch {
    // Cookie всё равно перестанет работать: JWT удалённого пользователя недействителен.
  }
  return new NextResponse(null, { status: 204 });
});
