"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ShareButton } from "@/components/share/share-button";
import { apiFetch } from "@/lib/api/browser";
import { dailyViewSchema, type DailyView } from "@/lib/shared/daily";

type State =
  { status: "loading" } | { status: "error" } | { status: "ready"; view: DailyView };

export function DailyCard({ onClose }: { onClose: () => void }) {
  const t = useTranslations("daily");
  const signs = useTranslations("natal.signs");
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void (async () => {
      try {
        const response = await apiFetch("/api/v1/daily", { signal: controller.signal });
        if (!response.ok) throw new Error("daily failed");
        const view = dailyViewSchema.parse(await response.json());
        setState({ status: "ready", view });
      } catch {
        if (!controller.signal.aborted) setState({ status: "error" });
      }
    })();
    return () => controller.abort();
  }, [attempt]);

  const view = state.status === "ready" ? state.view : null;

  return (
    <div
      role="dialog"
      aria-label={t("title")}
      className="absolute inset-x-3 top-3 z-30 max-h-[60%] overflow-y-auto rounded-2xl border border-gold/40 bg-velvet/95 p-4 shadow-lg"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-display text-2xl text-gold">{t("title")}</h2>
        <button
          type="button"
          className="min-h-11 shrink-0 px-2 text-base text-candle"
          onClick={onClose}
        >
          {t("close")}
        </button>
      </div>

      {state.status === "loading" ? (
        <p className="py-4 text-base text-candle">{t("loading")}</p>
      ) : null}

      {state.status === "error" ? (
        <div className="py-2">
          <p className="text-base text-candle">{t("error")}</p>
          <button
            type="button"
            className="mt-2 min-h-11 rounded-full border border-gold/40 px-4 text-gold"
            onClick={() => {
              setState({ status: "loading" });
              setAttempt((current) => current + 1);
            }}
          >
            {t("retry")}
          </button>
        </div>
      ) : null}

      {view ? (
        <div className="space-y-4 pt-2">
          {view.personal ? (
            <p className="font-serif text-xl leading-snug text-gold">{view.personal}</p>
          ) : null}
          {view.personalStatus === "needs_birth" ? (
            <p className="text-base text-candle">
              {t("needsBirth")}{" "}
              <Link href="/mapa" className="text-gold underline">
                {t("openChart")}
              </Link>
            </p>
          ) : null}
          {view.personalStatus === "unavailable" ? (
            <p className="text-base text-candle">{t("unavailable")}</p>
          ) : null}
          {view.personal || view.signText ? (
            <ShareButton type="daily" id="today" />
          ) : null}
          {view.sign && view.signText ? (
            <section>
              <h3 className="text-sm tracking-wide text-gold/80 uppercase">
                {t("forSign", { sign: signs(view.sign) })}
              </h3>
              <p className="mt-1 text-base leading-relaxed text-candle">
                {view.signText}
              </p>
            </section>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
