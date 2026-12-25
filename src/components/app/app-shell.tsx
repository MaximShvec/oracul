"use client";

import { useEffect, useLayoutEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { AccountNotice } from "@/components/account/account-notice";
import { useAvatar } from "@/components/avatar/use-avatar";
import { VeilProvider } from "@/components/fx/veil";
import { AppBackdrop } from "@/components/scene/app-backdrop";
import { Preloader } from "@/components/scene/preloader";
import { useTarotPreload } from "@/components/tarot/preload";
import { Loader } from "@/components/ui/loader";
import { ensureMe } from "@/lib/api/browser";
import { useUiStore } from "@/lib/ui-store";
import { BottomNav } from "./bottom-nav";

// Экран входа виден хотя бы столько, иначе при быстрой сети он мелькает. Чат грузится под ним.
const introMinMs = 1100;
const introFadeMs = 700;

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations("app");
  const inputFocused = useUiStore((state) => state.inputFocused);
  const setInputFocused = useUiStore((state) => state.setInputFocused);
  const me = useQuery({ queryKey: ["me"], queryFn: ensureMe });
  const completed = me.data?.profile.onboardingCompleted;
  const onOnboarding = pathname === "/onboarding";
  const redirecting =
    (completed === false && !onOnboarding) || (completed === true && onOnboarding);
  const savedCharacter = me.data?.profile.defaultCharacter;
  const seeded = useAvatar((state) => state.seeded);
  const seedCharacter = useAvatar((state) => state.seedCharacter);
  const unseedCharacter = useAvatar((state) => state.unseedCharacter);
  const waiting = me.isPending || redirecting || (completed === true && !seeded);
  const [intro, setIntro] = useState<"held" | "free" | "gone">("held");
  const leaving = intro !== "held" && !waiting;
  useTarotPreload(completed === true);

  useEffect(() => {
    const timer = window.setTimeout(() => setIntro("free"), introMinMs);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!leaving || intro === "gone") return;
    const timer = window.setTimeout(() => setIntro("gone"), introFadeMs);
    return () => window.clearTimeout(timer);
  }, [leaving, intro]);

  // До отрисовки экрана: иначе на миг виден персонаж по умолчанию вместо выбранного.
  useLayoutEffect(() => {
    if (completed === true) seedCharacter(savedCharacter);
    if (completed === false) unseedCharacter();
  }, [completed, savedCharacter, seedCharacter, unseedCharacter]);

  useEffect(() => {
    if (completed === false && !onOnboarding) {
      router.replace("/onboarding");
    }
    if (completed === true && onOnboarding) {
      router.replace("/chat");
    }
  }, [completed, onOnboarding, router]);

  const showNav = !onOnboarding && !inputFocused;

  return (
    <VeilProvider>
      <div className="grain relative min-h-dvh overflow-x-clip">
        <AppBackdrop />
        <div
          className={`app-column relative mx-auto flex min-h-dvh w-full flex-col md:w-[480px] ${
            pathname === "/chat" ? "" : "app-column-slab"
          }`}
          onFocusCapture={(event) => {
            const target = event.target;
            // Навигацию прячем только под экранной клавиатурой. С мышью панель прыгала бы
            // при потере фокуса, и клик по кнопке рядом с полем уходил в пустоту.
            if (
              (target instanceof HTMLInputElement ||
                target instanceof HTMLTextAreaElement) &&
              window.matchMedia("(pointer: coarse)").matches
            ) {
              setInputFocused(true);
            }
          }}
          onBlurCapture={() => {
            setInputFocused(false);
          }}
        >
          <div
            className={
              showNav
                ? "pb-[calc(var(--nav-h)+env(safe-area-inset-bottom))]"
                : "pb-[env(safe-area-inset-bottom)]"
            }
          >
            {waiting ? (
              intro === "gone" ? (
                <Loader text={t("loading")} className="pt-[32dvh]" />
              ) : null
            ) : me.isError ? (
              <div className="flex flex-col items-center px-6 pt-[30dvh] text-center">
                <p className="font-serif text-xl text-parchment/80 italic">
                  {t("authError")}
                </p>
                <button
                  type="button"
                  className="btn btn-ghost mt-6"
                  onClick={() => {
                    void me.refetch();
                  }}
                >
                  {t("retry")}
                </button>
              </div>
            ) : (
              children
            )}
          </div>
          {showNav ? <BottomNav /> : null}
          <AccountNotice />
        </div>
        {intro === "gone" ? null : (
          <Preloader brand={t("brand")} text={t("loading")} leaving={leaving} />
        )}
      </div>
    </VeilProvider>
  );
}
