import { NextResponse } from "next/server";
import { keepGoogleAnswer } from "@/lib/account/google";
import { getClientEnv } from "@/lib/env";
import { logger } from "@/lib/log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Сюда Google присылает форму с токеном. Проверка и вход идут следующим шагом, где уже видна сессия. */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const field = (name: string) => {
    const value = form?.get(name);
    return typeof value === "string" ? value : "";
  };
  const finish = new URL("/auth/google/finish", getClientEnv().NEXT_PUBLIC_APP_URL);
  const token = field("id_token");
  if (token) {
    await keepGoogleAnswer(field("state"), token);
  } else if (field("error") === "access_denied") {
    finish.searchParams.set("cancelled", "1");
  } else {
    logger.error({ code: field("error").slice(0, 60) }, "google returned no token");
  }
  return NextResponse.redirect(finish, 303);
}
