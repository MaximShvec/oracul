import { NextResponse } from "next/server";
import { errorJson, parseBody } from "@/lib/api/http";
import { loadProfile, updateProfile } from "@/lib/api/profile";
import { withAuth } from "@/lib/api/with-auth";
import { logger } from "@/lib/log";
import { patchMeSchema } from "@/lib/shared";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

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
  return new NextResponse(null, { status: 204 });
});
