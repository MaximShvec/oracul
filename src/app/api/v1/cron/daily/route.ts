import { NextResponse } from "next/server";
import { errorJson } from "@/lib/api/http";
import { runDailyCron, validBearer } from "@/lib/daily/cron";
import { getServerEnv } from "@/lib/env.server";
import { logger } from "@/lib/log";
import { DAILY_DEFAULT_TZ, isoDateSchema, localDate } from "@/lib/shared/daily";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function POST(request: Request): Promise<Response> {
  const secret = getServerEnv().CRON_SECRET;
  if (!secret) return errorJson("not_configured", "CRON_SECRET is not set.", 503);
  if (!validBearer(request.headers.get("authorization"), secret)) {
    return errorJson("unauthorized", "Invalid cron secret.", 401);
  }

  // 03:00 UTC — это полночь по Сан-Паулу (UTC−3, без летнего времени): стартует новый день.
  // `?date=` нужен для ручного дозаполнения.
  const requested = new URL(request.url).searchParams.get("date");
  const parsedDate = requested ? isoDateSchema.safeParse(requested) : null;
  if (parsedDate && !parsedDate.success) {
    return errorJson("invalid_date", "date must be YYYY-MM-DD.", 400);
  }
  const date = parsedDate?.success
    ? parsedDate.data
    : localDate(new Date(), DAILY_DEFAULT_TZ);

  try {
    const result = await runDailyCron({
      date,
      locale: "pt-BR",
      signal: request.signal,
    });
    if (result.status === "busy") {
      return NextResponse.json({ ok: false, status: "busy" }, { status: 409 });
    }
    const ok = result.failed === 0;
    return NextResponse.json({ ok, ...result }, { status: ok ? 200 : 207 });
  } catch (error) {
    logger.error(
      { err: error instanceof Error ? error.name : "error" },
      "daily cron failed",
    );
    return errorJson("cron_failed", "The daily job failed.", 500);
  }
}
