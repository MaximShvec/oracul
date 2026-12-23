/** Коды, которые понимает клиент: для каждого есть текст в i18n (account.errors). */
export type AccountErrorCode =
  "exists" | "not_found" | "bad_code" | "too_many" | "bad_email" | "failed";

const known: Record<string, AccountErrorCode> = {
  // Этот Google или эта почта уже принадлежат другому аккаунту.
  identity_already_exists: "exists",
  email_exists: "exists",
  user_already_exists: "exists",
  // signInWithOtp с shouldCreateUser: false и незнакомой почтой.
  otp_disabled: "not_found",
  user_not_found: "not_found",
  otp_expired: "bad_code",
  over_email_send_rate_limit: "too_many",
  over_request_rate_limit: "too_many",
  email_address_invalid: "bad_email",
  email_address_not_authorized: "bad_email",
};

export function accountError(code: string | null | undefined): AccountErrorCode {
  return (code && known[code]) || "failed";
}

export const accountErrorStatus: Record<AccountErrorCode, number> = {
  exists: 409,
  not_found: 404,
  bad_code: 400,
  too_many: 429,
  bad_email: 400,
  failed: 502,
};
