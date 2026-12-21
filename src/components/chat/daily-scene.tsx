"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { VeilLink } from "@/components/fx/veil";
import { ShareButton } from "@/components/share/share-button";
import { Icon } from "@/components/ui/icons";
import { Loader } from "@/components/ui/loader";
import { Ornament } from "@/components/ui/ornament";
import { apiFetch } from "@/lib/api/browser";
import { dailyViewSchema, type DailyView } from "@/lib/shared/daily";
import { plainReply } from "@/lib/shared/text";

type State =
  { status: "loading" } | { status: "error" } | { status: "ready"; view: DailyView };

/** Послание дня — отдельная сцена чата: персонаж в глубине, текст на первом плане. */
export function DailyScene({ onClose }: { onClose: () => void }) {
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
    <section aria-label={t("title")} className="step-in flex max-h-[68dvh] flex-col">
      <div className="flex items-center gap-3">
        <span className="glow-gold text-[#f1d99a]">
          <Icon name="sun" className="h-7 w-7" />
        </span>
        <h2 className="text-gilded flex-1 font-display text-2xl">{t("title")}</h2>
        <button
          type="button"
          aria-label={t("close")}
          className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full text-parchment/70"
          onClick={onClose}
        >
          <Icon name="close" className="h-6 w-6" />
        </button>
      </div>
      <Ornament className="mt-2" />

      <div className="mt-3 min-h-0 flex-1 overflow-y-auto overscroll-contain pb-2 [scrollbar-width:none]">
        {state.status === "loading" ? (
          <Loader text={t("loading")} className="py-6" />
        ) : null}

        {state.status === "error" ? (
          <div className="py-4 text-center">
            <p className="font-serif text-lg text-parchment/80 italic">{t("error")}</p>
            <button
              type="button"
              className="btn btn-ghost mt-3"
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
          <div className="space-y-4">
            {view.personal ? (
              <p className="rise-in font-serif text-[1.4rem] leading-snug text-parchment first-letter:float-left first-letter:mr-2 first-letter:font-display first-letter:text-5xl first-letter:leading-[0.9] first-letter:text-gold">
                {plainReply(view.personal)}
              </p>
            ) : null}
            {view.personalStatus === "needs_birth" ? (
              <p className="text-base text-parchment/80">
                {t("needsBirth")}{" "}
                <VeilLink href="/mapa" className="text-gold underline underline-offset-4">
                  {t("openChart")}
                </VeilLink>
              </p>
            ) : null}
            {view.personalStatus === "unavailable" ? (
              <p className="font-serif text-lg text-parchment/70 italic">
                {t("unavailable")}
              </p>
            ) : null}
            {view.sign && view.signText ? (
              <section
                className="rise-in surface rounded-2xl px-4 py-3"
                style={{ "--i": 2 } as CSSProperties}
              >
                <h3 className="font-display text-[0.65rem] tracking-[0.3em] text-gold/80 uppercase">
                  {t("forSign", { sign: signs(view.sign) })}
                </h3>
                <p className="mt-1.5 text-[0.95rem] leading-relaxed text-parchment/85">
                  {plainReply(view.signText)}
                </p>
              </section>
            ) : null}
            {view.personal || view.signText ? (
              <ShareButton className="flex justify-center" type="daily" id="today" />
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
