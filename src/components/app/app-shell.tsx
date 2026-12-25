"use client";

import { useEffect, useLayoutEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { AccountNotice } from "@/components/account/account-notice";
import { useAvatar } from "@/components/avatar/use-avatar";
import { VeilProvider } from "@/components/fx/veil";
import { useTarotPreload } from "@/components/tarot/preload";
import { Loader } from "@/components/ui/loader";
import { ensureMe } from "@/lib/api/browser";
import { useUiStore } from "@/lib/ui-store";
import { BottomNav } from "./bottom-nav";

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
  useTarotPreload(completed === true);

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
      <div className="grain relative min-h-dvh">
        {/* Фон с картинкой только на десктопе: на телефоне файл даже не запрашивается. */}
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0 hidden bg-cover bg-center md:block md:bg-[url(/bg-desktop.webp)]"
        >
          <div
            className="absolute inset-0"
            style={{
              backgroundImage:
                "radial-gradient(ellipse at 12% 50%, rgba(90,20,36,0.55), transparent 42%), radial-gradient(ellipse at 88% 40%, rgba(42,23,69,0.9), transparent 46%)",
            }}
          />
        </div>
        <div
          className="relative mx-auto flex min-h-dvh w-full flex-col md:w-[480px] md:shadow-[0_0_80px_rgba(0,0,0,0.8)]"
          style={{
            background:
              "radial-gradient(130% 55% at 50% -5%, rgba(42,23,69,0.9), transparent 62%), radial-gradient(100% 40% at 50% 105%, rgba(90,20,36,0.28), transparent 60%), #0e0b1f",
          }}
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
            {me.isPending || redirecting || (completed === true && !seeded) ? (
              <Loader text={t("loading")} className="pt-[32dvh]" />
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
      </div>
    </VeilProvider>
  );
}
