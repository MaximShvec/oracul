"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { SectionTitle } from "@/components/ui/section-title";
import { AccountForm } from "./account-form";
import { useAccount, useAccountUi } from "./use-account";

/** Раздел профиля: сохранить аккаунт, войти в другой или увидеть, куда он сохранён. */
export function AccountPanel() {
  const t = useTranslations("account");
  const account = useAccount();
  const section = useRef<HTMLElement>(null);
  const login = useAccountUi((state) => state.login);
  const setLogin = useAccountUi((state) => state.setLogin);
  const shown = account !== null;

  useEffect(() => {
    if (shown && login) {
      section.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [shown, login]);

  if (!account) return null;
  return (
    <section ref={section} className="mt-8 scroll-mt-6">
      <SectionTitle>{t("panelTitle")}</SectionTitle>
      {account.saved ? (
        <p className="mt-3 text-[0.95rem] leading-snug break-words text-parchment/80">
          {account.email ? t("savedAs", { email: account.email }) : t("savedPlain")}
        </p>
      ) : (
        <>
          <p className="mt-3 mb-4 text-[0.95rem] leading-snug text-parchment/80">
            {login ? t("loginWarning") : t("panelLead")}
          </p>
          <AccountForm
            key={login ? "login" : "link"}
            intent={login ? "login" : "link"}
            next="/perfil"
            onLogin={() => setLogin(true)}
          />
          <button
            type="button"
            className="mt-2 min-h-11 text-sm text-gold/85 underline decoration-gold/40 underline-offset-4"
            onClick={() => setLogin(!login)}
          >
            {login ? t("saveInstead") : t("haveAccount")}
          </button>
        </>
      )}
    </section>
  );
}
