"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { AccountForm } from "./account-form";
import { useAccount } from "./use-account";

/** «Já tenho conta» на первом экране онбординга: терять здесь ещё нечего, поэтому без предупреждений. */
export function LoginLink() {
  const t = useTranslations("account");
  const account = useAccount();
  const [open, setOpen] = useState(false);
  if (!account || account.saved) return null;
  if (open) {
    return (
      <div className="step-in mt-5">
        <AccountForm intent="login" next="/chat" />
      </div>
    );
  }
  return (
    <button
      type="button"
      className="mt-2 min-h-11 w-full text-[0.95rem] text-gold/90 underline decoration-gold/40 underline-offset-4"
      onClick={() => setOpen(true)}
    >
      {t("haveAccount")}
    </button>
  );
}
