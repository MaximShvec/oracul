"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Icon } from "@/components/ui/icons";
import { track } from "@/lib/analytics/client";
import { parseOutcome } from "@/lib/shared/account";
import { useAccountUi } from "./use-account";

/** Итог входа или сохранения. После Google сервер возвращает его в ?account=. */
export function AccountNotice() {
  const t = useTranslations("account");
  const router = useRouter();
  const outcome = useAccountUi((state) => state.outcome);
  const setOutcome = useAccountUi((state) => state.setOutcome);
  const setLogin = useAccountUi((state) => state.setLogin);

  useEffect(() => {
    const url = new URL(window.location.href);
    const returned = parseOutcome(url.searchParams.get("account"));
    if (!url.searchParams.has("account")) return;
    url.searchParams.delete("account");
    window.history.replaceState(null, "", url.pathname + url.search);
    if (!returned) return;
    if (returned === "saved") track("account_saved", { method: "google" });
    setOutcome(returned);
  }, [setOutcome]);

  useEffect(() => {
    if (!outcome || outcome === "exists") return;
    const timer = window.setTimeout(() => setOutcome(null), 9000);
    return () => window.clearTimeout(timer);
  }, [outcome, setOutcome]);

  if (!outcome) return null;
  return (
    <div
      role="status"
      className="surface fixed inset-x-0 top-[max(0.75rem,env(safe-area-inset-top))] z-[55] mx-auto w-[calc(100%-2rem)] rounded-3xl py-3 pr-2 pl-5 md:w-[448px]"
      style={{
        background: "#1a1033",
        animation: "step-in 600ms var(--ease-mystic) both",
      }}
    >
      <div className="flex items-start gap-2">
        <p className="flex-1 py-2 text-[0.95rem] leading-snug text-parchment/90">
          {t(`outcomes.${outcome}`)}
        </p>
        <button
          type="button"
          aria-label={t("close")}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-parchment/70"
          onClick={() => setOutcome(null)}
        >
          <Icon name="close" className="h-5 w-5" />
        </button>
      </div>
      {outcome === "exists" ? (
        <button
          type="button"
          className="btn btn-ghost mt-1 mb-1 min-h-11 px-4 text-[0.68rem]"
          onClick={() => {
            setOutcome(null);
            setLogin(true);
            router.push("/perfil");
          }}
        >
          {t("loginInstead")}
        </button>
      ) : null}
    </div>
  );
}
