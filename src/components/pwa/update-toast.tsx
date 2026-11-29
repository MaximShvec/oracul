"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useSerwist } from "@serwist/turbopack/react";

export function UpdateToast() {
  const t = useTranslations("pwa");
  const { serwist } = useSerwist();
  const [waiting, setWaiting] = useState(false);

  useEffect(() => {
    if (!serwist) return;
    const onWaiting = () => setWaiting(true);
    serwist.addEventListener("waiting", onWaiting);
    return () => serwist.removeEventListener("waiting", onWaiting);
  }, [serwist]);

  if (!waiting || !serwist) return null;

  const update = () => {
    serwist.addEventListener("controlling", () => window.location.reload());
    serwist.messageSkipWaiting();
  };

  return (
    <div
      role="status"
      className="fixed inset-x-0 top-[max(0.75rem,env(safe-area-inset-top))] z-50 mx-auto flex w-[calc(100%-2rem)] items-center justify-between gap-3 rounded-2xl border border-gold/40 bg-velvet px-4 py-3 md:w-[448px]"
    >
      <span className="text-base text-candle">{t("updateAvailable")}</span>
      <button
        type="button"
        className="min-h-11 rounded-full border border-gold/40 bg-bordeaux px-4 text-gold"
        onClick={update}
      >
        {t("update")}
      </button>
    </div>
  );
}
