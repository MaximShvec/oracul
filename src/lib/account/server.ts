import "server-only";
import type { NextResponse } from "next/server";
import { errorJson, type ApiErrorBody } from "@/lib/api/http";
import { clientIp } from "@/lib/api/ip";
import { rateLimiter } from "@/lib/api/rate-limit";
import { billing } from "@/lib/billing";
import { getServerEnv } from "@/lib/env.server";
import { logger } from "@/lib/log";
import type { AccountMethod } from "@/lib/shared/account";
import { ACCOUNT_SAVED_BONUS } from "@/lib/shared/velas";
import { accountError, accountErrorStatus, type AccountErrorCode } from "./errors";

const WINDOW_MS = 15 * 60_000;

export function methodEnabled(method: AccountMethod): boolean {
  return getServerEnv().ACCOUNT_METHODS.includes(method);
}

export function accountFailure(code: AccountErrorCode): NextResponse<ApiErrorBody> {
  return errorJson(code, "Account request failed.", accountErrorStatus[code]);
}

/** Ответ на ошибку Supabase. В лог идёт только код: в тексте ошибки может быть почта. */
export function supabaseFailure(
  error: { code?: string },
  action: string,
): NextResponse<ApiErrorBody> {
  const code = accountError(error.code);
  if (code === "failed")
    logger.error({ code: error.code, action }, "account step failed");
  return accountFailure(code);
}

/** Письма: мягкий лимит на IP (за CGNAT тысячи людей) и жёсткий на адрес получателя. */
export function allowEmailSend(request: Request, email: string): boolean {
  return (
    rateLimiter.take(`account-ip:${clientIp(request)}`, 40, WINDOW_MS).ok &&
    rateLimiter.take(`account-send:${email}`, 4, WINDOW_MS).ok
  );
}

/** Перебор кода: Supabase видит только IP нашего сервера, поэтому считаем попытки сами. */
export function allowCodeAttempt(email: string): boolean {
  return rateLimiter.take(`account-code:${email}`, 6, WINDOW_MS).ok;
}

/** Разовый подарок. Сбой начисления не должен ломать уже состоявшееся сохранение. */
export async function rewardSavedAccount(userId: string): Promise<void> {
  try {
    await billing.credit(
      userId,
      ACCOUNT_SAVED_BONUS,
      "account_saved",
      `account_saved:${userId}`,
    );
  } catch (error) {
    logger.error(
      { err: error instanceof Error ? error.name : "error", userId },
      "account bonus was not credited",
    );
  }
}
