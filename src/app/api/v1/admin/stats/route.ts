import { NextResponse } from "next/server";
import { errorJson } from "@/lib/api/http";
import { currentAdmin } from "@/lib/admin/auth";
import { parseRange } from "@/lib/admin/range";
import { loadAdminStats } from "@/lib/admin/stats";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const admin = await currentAdmin();
  // Для чужих — 404: наличие админки не раскрываем.
  if (!admin) return errorJson("not_found", "Not found.", 404);
  const params = new URL(request.url).searchParams;
  const stats = await loadAdminStats(parseRange(params.get("from"), params.get("to")));
  return NextResponse.json(stats, { headers: { "Cache-Control": "private, no-store" } });
}
