"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { SectionTitle } from "@/components/ui/section-title";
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
    <section className="mt-10">
      <SectionTitle>{t("deleteTitle")}</SectionTitle>
      <p className="mt-3 text-[0.95rem] leading-snug text-parchment/70">
        {t("deleteLead")}
      </p>
      {phase === "idle" ? (
        <button
          type="button"
          className="mt-4 min-h-11 text-sm text-[#e7a3a3] underline decoration-[#e7a3a3]/40 underline-offset-4"
          onClick={() => setPhase("confirm")}
        >
          {t("deleteButton")}
        </button>
      ) : (
        <div
          role="alertdialog"
          aria-label={t("deleteConfirmTitle")}
          className="step-in mt-4 rounded-3xl border border-bordeaux bg-gradient-to-b from-bordeaux/45 to-bordeaux/15 p-5"
        >
          <p className="text-gilded font-display text-lg">{t("deleteConfirmTitle")}</p>
          <p className="mt-1 text-[0.95rem] text-parchment/85">
            {t("deleteConfirmText")}
          </p>
          {phase === "error" ? (
            <p className="mt-2 text-sm text-candle">{t("deleteError")}</p>
          ) : null}
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              disabled={phase === "working"}
              className="btn btn-ghost flex-1 px-3"
              onClick={() => setPhase("idle")}
            >
              {t("deleteCancel")}
            </button>
            <button
              type="button"
              disabled={phase === "working"}
              className="btn btn-primary flex-1 px-3"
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
