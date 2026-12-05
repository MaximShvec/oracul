"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Icon } from "@/components/ui/icons";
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
        className="inline-flex min-h-11 items-center gap-2 px-2 font-display text-[0.68rem] tracking-[0.2em] text-gold uppercase disabled:opacity-60"
        onClick={() => void onClick()}
      >
        <Icon name="share" className={`h-4.5 w-4.5 ${busy ? "shimmer" : ""}`} />
        {busy ? t("busy") : t("button")}
      </button>
      {failed ? (
        <p role="alert" className="mt-1 text-sm text-mist">
          {t("error")}
        </p>
      ) : null}
    </div>
  );
}
