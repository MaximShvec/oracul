"use client";

import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { track } from "@/lib/analytics/client";
import { apiFetch } from "@/lib/api/browser";
import { googleBlockedIn } from "@/lib/account/offer";
import type { AccountIntent, AccountReturnPath } from "@/lib/shared/account";
import { accountKey, useAccount, useAccountUi } from "./use-account";

const errorCodes = [
  "exists",
  "not_found",
  "bad_code",
  "too_many",
  "bad_email",
  "failed",
] as const;
type ErrorCode = (typeof errorCodes)[number];

async function readError(response: Response): Promise<ErrorCode> {
  const body = (await response.json().catch(() => null)) as {
    error?: { code?: string };
  } | null;
  return errorCodes.find((code) => code === body?.error?.code) ?? "failed";
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59A14.5 14.5 0 0 1 9.77 24c0-1.6.28-3.14.76-4.59l-7.98-6.19A23.99 23.99 0 0 0 0 24c0 3.87.92 7.53 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

/** Google и почта с кодом. link сохраняет текущий аккаунт, login входит в уже сохранённый. */
export function AccountForm({
  intent,
  next,
  onLogin,
}: {
  intent: AccountIntent;
  next: AccountReturnPath;
  /** «Войти в тот аккаунт», когда почта уже занята. */
  onLogin?: () => void;
}) {
  const t = useTranslations("account");
  const queryClient = useQueryClient();
  const account = useAccount();
  const setOutcome = useAccountUi((state) => state.setOutcome);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"start" | "code">("start");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ErrorCode | null>(null);
  if (!account) return null;

  const google =
    account.methods.includes("google") && !googleBlockedIn(navigator.userAgent);
  const byEmail = account.methods.includes("email");

  /** true — запрос прошёл. Кнопки остаются занятыми только на время запроса. */
  const post = async (path: string, body: unknown): Promise<Response | null> => {
    setBusy(true);
    setError(null);
    try {
      const response = await apiFetch(path, {
        method: "POST",
        body: JSON.stringify(body),
      });
      if (response.ok) return response;
      setError(await readError(response));
    } catch {
      setError("failed");
    }
    setBusy(false);
    return null;
  };

  const startGoogle = async () => {
    const response = await post("/api/v1/auth/google", { intent, next });
    if (!response) return;
    const { url } = (await response.json()) as { url: string };
    window.location.assign(url);
  };

  const sendCode = async (event: FormEvent) => {
    event.preventDefault();
    if (!(await post("/api/v1/auth/email", { intent, email }))) return;
    setBusy(false);
    setCode("");
    setStep("code");
  };

  const verify = async (event: FormEvent) => {
    event.preventDefault();
    if (!(await post("/api/v1/auth/email/verify", { intent, email, code }))) return;
    if (intent === "login") {
      // Полная перезагрузка: в памяти не должно остаться ничего от прежнего аккаунта.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/chat?account=welcome");
      return;
    }
    track("account_saved", { method: "email" });
    setOutcome("saved");
    setBusy(false);
    for (const queryKey of [accountKey, ["me"], ["wallet"]]) {
      void queryClient.invalidateQueries({ queryKey });
    }
  };

  const problem = error ? (
    <p role="alert" className="mt-3 text-[0.95rem] leading-snug text-candle">
      {t(`errors.${error}`)}{" "}
      {error === "exists" && onLogin ? (
        <button
          type="button"
          className="min-h-11 text-gold underline underline-offset-4"
          onClick={onLogin}
        >
          {t("loginInstead")}
        </button>
      ) : null}
    </p>
  ) : null;

  if (step === "code") {
    return (
      <form className="step-in" onSubmit={(event) => void verify(event)}>
        <p className="text-[0.95rem] leading-snug text-parchment/80">
          {t("codeSent", { email })}
        </p>
        <input
          value={code}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={10}
          aria-label={t("code")}
          placeholder={t("code")}
          onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
          className="field mt-3 text-center text-xl tracking-[0.3em] placeholder:text-base placeholder:tracking-normal"
        />
        {problem}
        <button
          type="submit"
          disabled={busy || code.length < 6}
          className="btn btn-primary mt-3 w-full"
        >
          {t("confirm")}
        </button>
        <button
          type="button"
          disabled={busy}
          className="mt-1 min-h-11 w-full text-sm text-mist"
          onClick={() => {
            setError(null);
            setStep("start");
          }}
        >
          {t("changeEmail")}
        </button>
      </form>
    );
  }

  return (
    <div>
      {google ? (
        <button
          type="button"
          disabled={busy}
          className="flex min-h-13 w-full items-center justify-center gap-3 rounded-full bg-[#f2f2f2] px-5 font-sans text-[0.98rem] font-medium text-[#1f1f1f] transition-transform active:scale-[0.98] disabled:opacity-50"
          onClick={() => void startGoogle()}
        >
          <GoogleMark />
          {t("google")}
        </button>
      ) : null}
      {google && byEmail ? (
        <p className="my-2.5 text-center text-sm text-mist">{t("or")}</p>
      ) : null}
      {byEmail ? (
        <form onSubmit={(event) => void sendCode(event)}>
          <input
            type="email"
            required
            value={email}
            autoComplete="email"
            maxLength={200}
            aria-label={t("email")}
            placeholder={t("email")}
            onChange={(event) => setEmail(event.target.value)}
            className="field"
          />
          <button
            type="submit"
            disabled={busy || !email.includes("@")}
            className="btn btn-ghost mt-2.5 w-full"
          >
            {t("sendCode")}
          </button>
        </form>
      ) : null}
      {problem}
    </div>
  );
}
