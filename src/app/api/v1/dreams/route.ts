import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api/with-auth";
import { listDreams } from "@/lib/dreams/save";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = withAuth(async ({ user }) => {
  const body = await listDreams(user.id);
  return NextResponse.json(body);
});
