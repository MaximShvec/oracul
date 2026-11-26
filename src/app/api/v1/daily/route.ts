import { NextResponse } from "next/server";
import { loadProfile } from "@/lib/api/profile";
import { withAuth } from "@/lib/api/with-auth";
import { buildDailyView } from "@/lib/daily/view";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export const GET = withAuth(async ({ user }) => {
  const profile = await loadProfile(user.id);
  const view = await buildDailyView({ userId: user.id, profile });
  return NextResponse.json(view, { headers: { "Cache-Control": "private, no-store" } });
});
