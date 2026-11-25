import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api/with-auth";
import { loadNatalChart } from "@/lib/natal/load";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = withAuth(async ({ user }) => {
  const body = await loadNatalChart(user.id);
  return NextResponse.json(body);
});
