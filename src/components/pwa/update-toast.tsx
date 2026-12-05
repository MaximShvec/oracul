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
      className="surface fixed inset-x-0 top-[max(0.75rem,env(safe-area-inset-top))] z-50 mx-auto flex w-[calc(100%-2rem)] items-center justify-between gap-3 rounded-full bg-background/85 py-1.5 pr-1.5 pl-5 md:w-[448px]"
      style={{ animation: "step-in 600ms var(--ease-mystic) both" }}
    >
      <span className="text-[0.95rem] text-parchment/90">{t("updateAvailable")}</span>
      <button
        type="button"
        className="btn btn-primary min-h-10 px-4 text-[0.68rem]"
        onClick={update}
      >
        {t("update")}
      </button>
    </div>
  );
}
