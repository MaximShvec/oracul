"use client";

import { useTranslations } from "next-intl";
import { useAvatar } from "@/components/avatar/use-avatar";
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

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <button
        type="button"
        className="absolute inset-0 bg-background/70"
        aria-label={t("later")}
        onClick={close}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pwa-install-title"
        className="relative w-full rounded-t-3xl border-t border-gold/30 bg-background px-6 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] md:w-[480px]"
      >
        {platform === "ios" ? (
          <>
            <h2 id="pwa-install-title" className="font-display text-2xl text-gold">
              {t("iosTitle")}
            </h2>
            <ol className="mt-4 space-y-4 text-base leading-relaxed text-candle">
              <li className="flex gap-3">
                <ShareIcon />
                <span>{t("iosStep1")}</span>
              </li>
              <li className="flex gap-3">
                <PlusIcon />
                <span>{t("iosStep2")}</span>
              </li>
              <li className="flex gap-3">
                <CheckIcon />
                <span>{t("iosStep3")}</span>
              </li>
            </ol>
            <button
              type="button"
              className="mt-6 min-h-12 w-full rounded-full border border-gold/40 bg-bordeaux px-6 text-gold"
              onClick={close}
            >
              {t("iosDone")}
            </button>
          </>
        ) : (
          <>
            <h2 id="pwa-install-title" className="font-display text-2xl text-gold">
              {t("installTitle", { name: characters[characterId].name })}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-candle">
              {t("installLead")}
            </p>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                className="min-h-12 flex-1 rounded-full border border-gold/30 px-4 text-candle"
                onClick={close}
              >
                {t("later")}
              </button>
              <button
                type="button"
                className="min-h-12 flex-1 rounded-full border border-gold/40 bg-bordeaux px-4 text-gold"
                onClick={() => {
                  void install();
                }}
              >
                {t("install")}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

const iconProps = {
  width: 28,
  height: 28,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
  className: "mt-0.5 shrink-0 text-gold",
} as const;

function ShareIcon() {
  return (
    <svg {...iconProps}>
      <path d="M12 3v12M8 7l4-4 4 4M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg {...iconProps}>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="M12 8v8M8 12h8" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg {...iconProps}>
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12 3 3 5-6" />
    </svg>
  );
}
