import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api/with-auth";
import { listReadings } from "@/lib/tarot/readings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = withAuth(async ({ request, user }) => {
  const raw = Number(new URL(request.url).searchParams.get("limit") ?? 30);
  const limit = Number.isFinite(raw) ? Math.min(50, Math.max(1, Math.trunc(raw))) : 30;
  const readings = await listReadings(user.id, limit);
  return NextResponse.json({ readings });
});
