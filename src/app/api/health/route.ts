import { NextResponse } from "next/server";
import { appVersion } from "@/lib/shared";

export const runtime = "nodejs";

export function GET() {
  return NextResponse.json({ ok: true, version: appVersion });
}
