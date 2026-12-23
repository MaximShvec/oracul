"use client";

import type { CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { AccountScene } from "@/components/account/account-scene";
import { useAccountOffer } from "@/components/account/use-account";
import { useAvatar } from "@/components/avatar/use-avatar";
import { SmokeAmbient } from "@/components/fx/smoke";
import { Icon } from "@/components/ui/icons";
import { Ornament } from "@/components/ui/ornament";
import { Portrait } from "@/components/ui/portrait";
import { writeDismissedAt } from "@/lib/pwa/storage";
import { usePwa } from "@/lib/pwa/store";
import { characters } from "@/lib/shared";

export function InstallPrompt() {
  const t = useTranslations("pwa");
  const characterId = useAvatar((state) => state.characterId);
  const platform = usePwa((state) => state.offer);
  const deferred = usePwa((state) => state.deferred);
  const setDeferred = usePwa((state) => state.setDeferred);
  const setOffer = usePwa((state) => state.setOffer);
  const offerAccount = useAccountOffer();
  const open = platform !== "none";

  if (!open) return null;

  const close = () => {
    writeDismissedAt(Date.now());
    setOffer("none");
  };

  const install = async () => {
    if (!deferred) return;
    setOffer("none");
    await deferred.prompt();
    const choice = await deferred.userChoice;
    setDeferred(null);
    if (choice.outcome === "dismissed") writeDismissedAt(Date.now());
  };

  // У PWA на iPhone своё хранилище, отдельное от Safari: без сохранения аккаунта история не переедет.
  if (platform === "ios" && offerAccount) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        className="fixed inset-0 z-50 flex justify-center overflow-y-auto"
        style={{ animation: "fade-in 600ms var(--ease-mystic) both" }}
      >
        <div className="fixed inset-0 bg-background/95 backdrop-blur-xl" />
        <div className="relative my-auto w-full max-w-[480px] px-7 py-10">
          <AccountScene
            characterId={characterId}
            reason="install"
            next="/chat"
            onLogin={() => setOffer("none")}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-install-title"
      className="fixed inset-0 z-50 flex justify-center"
      style={{ animation: "fade-in 600ms var(--ease-mystic) both" }}
    >
      <div className="absolute inset-0 bg-background/80 backdrop-blur-xl" />
      <div className="relative flex w-full max-w-[480px] flex-col overflow-hidden px-7 pt-[max(3rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <SmokeAmbient />
        <div className="relative flex flex-1 flex-col items-center justify-center text-center">
          <div style={{ animation: "medallion-in 900ms var(--ease-mystic) 150ms both" }}>
            <Portrait characterId={characterId} className="h-32 w-32" />
          </div>
          <h2
            id="pwa-install-title"
            className="text-gilded step-in mt-7 font-display text-[1.75rem] leading-tight"
          >
            {platform === "ios"
              ? t("iosTitle")
              : t("installTitle", { name: characters[characterId].name })}
          </h2>
          <Ornament className="mt-3 w-2/3" />
          {platform === "ios" ? (
            <ol className="mt-6 space-y-4 text-left text-[0.95rem] leading-snug text-parchment/85">
              {(
                [
                  ["share", "iosStep1"],
                  ["plus", "iosStep2"],
                  ["star", "iosStep3"],
                ] as const
              ).map(([icon, key], index) => (
                <li
                  key={key}
                  className="rise-in flex items-start gap-3.5"
                  style={{ "--i": index + 3 } as CSSProperties}
                >
                  <span className="surface flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#f1d99a]">
                    <Icon name={icon} className="h-5 w-5" />
                  </span>
                  <span className="pt-2">{t(key)}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="rise-in mt-5 max-w-xs font-serif text-[1.3rem] leading-snug text-parchment/85 italic">
              {t("installLead")}
            </p>
          )}
        </div>
        {platform === "ios" ? (
          <button
            type="button"
            className="btn btn-primary relative w-full"
            onClick={close}
          >
            {t("iosDone")}
          </button>
        ) : (
          <div className="relative flex flex-col gap-2">
            <button
              type="button"
              className="btn btn-primary w-full"
              onClick={() => {
                void install();
              }}
            >
              {t("install")}
            </button>
            <button type="button" className="btn min-h-11 text-mist" onClick={close}>
              {t("later")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
