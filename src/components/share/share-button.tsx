"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Icon } from "@/components/ui/icons";
import { track } from "@/lib/analytics/client";
import { canShareFiles, fetchShareImage, shareFile } from "@/lib/share/client";
import type { ShareType } from "@/lib/share/types";
import { SharePanel, type ShareCardState } from "./share-panel";

type Props = {
  type: ShareType;
  id: string;
  quote?: string | null;
  className?: string;
};

/** Телефон — сразу системная панель. Десктоп или отказ браузера — своя, с готовой картинкой. */
export function ShareButton({ type, id, quote, className }: Props) {
  const t = useTranslations("share");
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [card, setCard] = useState<ShareCardState>({ status: "loading" });

  const onShared = (via: string) => track("share_created", { type, via });

  const load = async (): Promise<Blob | null> => {
    setBusy(true);
    setCard({ status: "loading" });
    const blob = await fetchShareImage(type, id, quote);
    setCard(blob ? { status: "ready", blob } : { status: "error" });
    setBusy(false);
    return blob;
  };

  const onClick = async () => {
    if (busy) return;
    const system = window.matchMedia("(pointer: coarse)").matches && canShareFiles();
    if (!system) {
      setOpen(true);
      await load();
      return;
    }
    const blob = await load();
    const outcome = blob ? await shareFile(blob, `${t("fileName")}-${type}`) : "failed";
    if (outcome === "shared") onShared("system");
    if (outcome === "failed") setOpen(true);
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
      {open ? (
        <SharePanel
          type={type}
          card={card}
          onRetry={() => void load()}
          onShared={onShared}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </div>
  );
}
