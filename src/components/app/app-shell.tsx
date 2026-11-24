"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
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
    <div className="relative min-h-dvh bg-background">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 hidden md:block"
        style={{
          backgroundImage:
            "radial-gradient(ellipse at 12% 50%, rgba(90,20,36,0.55), transparent 42%), radial-gradient(ellipse at 88% 40%, rgba(42,23,69,0.9), transparent 46%), url(/bg-desktop.webp)",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      <div
        className="relative mx-auto flex min-h-dvh w-full flex-col bg-background md:w-[480px]"
        onFocusCapture={(event) => {
          const target = event.target;
          if (
            target instanceof HTMLInputElement ||
            target instanceof HTMLTextAreaElement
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
          {me.isPending || redirecting ? (
            <p className="px-6 pt-16 font-serif text-xl text-candle">{t("loading")}</p>
          ) : me.isError ? (
            <div className="px-6 pt-16">
              <p className="font-serif text-xl text-candle">{t("authError")}</p>
              <button
                type="button"
                className="mt-6 min-h-12 rounded-full border border-gold/40 px-6 text-sm tracking-wide text-gold"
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
      </div>
    </div>
  );
}
