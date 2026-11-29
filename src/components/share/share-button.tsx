"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { track } from "@/lib/analytics/client";
import { fetchShareImage, shareOrDownload } from "@/lib/share/client";
import type { ShareType } from "@/lib/share/types";

type Props = {
  type: ShareType;
  id: string;
  quote?: string | null;
  className?: string;
};

export function ShareButton({ type, id, quote, className }: Props) {
  const t = useTranslations("share");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const onClick = async () => {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    const blob = await fetchShareImage(type, id, quote);
    if (!blob) {
      setFailed(true);
      setBusy(false);
      return;
    }
    const outcome = await shareOrDownload(blob, `${t("fileName")}-${type}`);
    if (outcome === "shared" || outcome === "downloaded")
      track("share_created", { type });
    setBusy(false);
  };

  return (
    <div className={className}>
      <button
        type="button"
        disabled={busy}
        className="min-h-11 rounded-full border border-gold/40 px-5 text-gold disabled:opacity-60"
        onClick={() => void onClick()}
      >
        {busy ? t("busy") : t("button")}
      </button>
      {failed ? (
        <p role="alert" className="mt-2 text-sm text-candle/80">
          {t("error")}
        </p>
      ) : null}
    </div>
  );
}
