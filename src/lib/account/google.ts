import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getClientEnv } from "@/lib/env";
import {
  accountIntents,
  accountReturnPaths,
  type AccountIntent,
  type AccountOutcome,
  type AccountReturnPath,
} from "@/lib/shared/account";
import { loadProfile } from "@/lib/api/profile";
import { rewardSavedAccount } from "./server";

const FLOW_COOKIE = "oracul-google";
const TOKEN_COOKIE = "oracul-google-token";
const GOOGLE_AUTHORIZE = "https://accounts.google.com/o/oauth2/v2/auth";

const flowSchema = z.object({
  state: z.string().min(1),
  nonce: z.string().min(1),
  intent: z.enum(accountIntents),
  next: z.enum(accountReturnPaths),
});
export type GoogleFlow = z.infer<typeof flowSchema>;

const answerSchema = z.object({ state: z.string(), token: z.string().min(1) });

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: getClientEnv().NEXT_PUBLIC_APP_URL.startsWith("https://"),
    path: "/auth/google",
    maxAge,
  };
}

function parseCookie<T>(schema: z.ZodType<T>, value: string | undefined): T | null {
  try {
    return schema.parse(JSON.parse(value ?? ""));
  } catch {
    return null;
  }
}

/**
 * Вход без посредника: Google возвращает человека на наш домен и показывает его, а не адрес Supabase.
 * Просим только id_token, поэтому секрет клиента серверу не нужен.
 */
export async function startGoogleFlow(
  clientId: string,
  intent: AccountIntent,
  next: AccountReturnPath,
): Promise<string> {
  const flow: GoogleFlow = {
    state: randomBytes(32).toString("base64url"),
    nonce: randomBytes(32).toString("base64url"),
    intent,
    next,
  };
  (await cookies()).set(FLOW_COOKIE, JSON.stringify(flow), cookieOptions(600));
  const url = new URL(GOOGLE_AUTHORIZE);
  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: new URL(
      "/auth/google/callback",
      getClientEnv().NEXT_PUBLIC_APP_URL,
    ).toString(),
    response_type: "id_token",
    response_mode: "form_post",
    scope: "openid email profile",
    state: flow.state,
    // Supabase сравнивает хеш исходного nonce с тем, что стоит в токене.
    nonce: createHash("sha256").update(flow.nonce).digest("hex"),
    prompt: "select_account",
  }).toString();
  return url.toString();
}

/** Ответ Google приходит POST-запросом с чужого сайта, поэтому сессии в нём ещё нет: откладываем токен. */
export async function keepGoogleAnswer(state: string, token: string): Promise<void> {
  (await cookies()).set(
    TOKEN_COOKIE,
    JSON.stringify({ state, token }),
    cookieOptions(60),
  );
}

/** Одноразово отдаёт начатый вход. Токен есть, только если его принёс тот же вход из того же браузера. */
export async function takeGoogleFlow(): Promise<{
  flow: GoogleFlow | null;
  token: string | null;
}> {
  const jar = await cookies();
  const flow = parseCookie(flowSchema, jar.get(FLOW_COOKIE)?.value);
  const answer = parseCookie(answerSchema, jar.get(TOKEN_COOKIE)?.value);
  jar.set(FLOW_COOKIE, "", cookieOptions(0));
  jar.set(TOKEN_COOKIE, "", cookieOptions(0));
  const matches = flow !== null && answer !== null && flow.state === answer.state;
  return { flow, token: matches ? answer.token : null };
}

export function backToApp(next: AccountReturnPath, outcome: AccountOutcome | null) {
  const url = new URL(next, getClientEnv().NEXT_PUBLIC_APP_URL);
  if (outcome) url.searchParams.set("account", outcome);
  return NextResponse.redirect(url, 303);
}

export async function googleOutcome(
  intent: AccountIntent,
  userId: string,
): Promise<AccountOutcome> {
  if (intent === "link") {
    await rewardSavedAccount(userId);
    return "saved";
  }
  const profile = await loadProfile(userId);
  return profile?.onboardingCompleted ? "welcome" : "fresh";
}
