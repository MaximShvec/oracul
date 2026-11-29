"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { reset } from "@/lib/analytics/client";
import { apiFetch } from "@/lib/api/browser";

type Phase = "idle" | "confirm" | "working" | "error";

export function DeleteAccount() {
  const t = useTranslations("profile");
  const router = useRouter();
  const queryClient = useQueryClient();
  const [phase, setPhase] = useState<Phase>("idle");

  const remove = async () => {
    setPhase("working");
    try {
      const response = await apiFetch("/api/v1/me", { method: "DELETE" });
      if (!response.ok) {
        setPhase("error");
        return;
      }
    } catch {
      setPhase("error");
      return;
    }
    reset();
    queryClient.clear();
    // Старая сессия удалена; на /chat откроется новая анонимная и начнётся онбординг.
    router.replace("/chat");
  };

  return (
    <section className="mt-10 border-t border-gold/20 pt-6">
      <h2 className="font-display text-xl text-gold">{t("deleteTitle")}</h2>
      <p className="mt-2 text-base text-candle">{t("deleteLead")}</p>
      {phase === "idle" ? (
        <button
          type="button"
          className="mt-3 min-h-12 rounded-full border border-bordeaux bg-bordeaux/40 px-5 text-gold"
          onClick={() => setPhase("confirm")}
        >
          {t("deleteButton")}
        </button>
      ) : (
        <div
          role="alertdialog"
          aria-label={t("deleteConfirmTitle")}
          className="mt-3 rounded-control border border-bordeaux bg-bordeaux/30 p-4"
        >
          <p className="font-display text-lg text-gold">{t("deleteConfirmTitle")}</p>
          <p className="mt-1 text-base text-candle">{t("deleteConfirmText")}</p>
          {phase === "error" ? (
            <p className="mt-2 text-base text-candle">{t("deleteError")}</p>
          ) : null}
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              disabled={phase === "working"}
              className="min-h-12 flex-1 rounded-full border border-gold/30 px-4 text-candle disabled:opacity-40"
              onClick={() => setPhase("idle")}
            >
              {t("deleteCancel")}
            </button>
            <button
              type="button"
              disabled={phase === "working"}
              className="min-h-12 flex-1 rounded-full border border-gold/40 bg-bordeaux px-4 text-gold disabled:opacity-40"
              onClick={() => {
                void remove();
              }}
            >
              {phase === "working" ? t("deleteWorking") : t("deleteConfirmYes")}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
