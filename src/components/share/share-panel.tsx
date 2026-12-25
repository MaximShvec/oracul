"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Icon } from "@/components/ui/icons";
import { Ornament } from "@/components/ui/ornament";
import { canShareFiles, copyImage, downloadImage, shareFile } from "@/lib/share/client";
import { shareLink, shareTargets, type ShareTarget } from "@/lib/share/links";
import type { ShareType } from "@/lib/share/types";
import { BrandIcon } from "./brand-icon";

export type ShareCardState =
  { status: "loading" } | { status: "error" } | { status: "ready"; blob: Blob };

const targetNames: Record<ShareTarget, string> = {
  whatsapp: "WhatsApp",
  telegram: "Telegram",
  facebook: "Facebook",
  x: "X",
};

function siteUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL || window.location.origin;
}

/** Своя панель «Поделиться»: для десктопа и для браузеров, где системная недоступна. */
export function SharePanel({
  type,
  card,
  onRetry,
  onShared,
  onClose,
}: {
  type: ShareType;
  card: ShareCardState;
  onRetry: () => void;
  onShared: (via: string) => void;
  onClose: () => void;
}) {
  const t = useTranslations("share");
  const dialog = useRef<HTMLDialogElement>(null);
  const [notice, setNotice] = useState<"copied" | "copyFailed" | "saved" | null>(null);
  const blob = card.status === "ready" ? card.blob : null;
  const fileName = `${t("fileName")}-${type}`;

  // Верхний слой браузера: панель не зависит от трансформаций и обрезки у родителей.
  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);

  const openTarget = async (target: ShareTarget) => {
    if (!blob) return;
    // Ссылки соцсетей не принимают картинку, поэтому кладём её в буфер: останется вставить.
    setNotice((await copyImage(blob)) ? "copied" : "copyFailed");
    window.open(
      shareLink(target, t(`text.${type}`), siteUrl()),
      "_blank",
      "noopener,noreferrer",
    );
    onShared(target);
  };

  const openApps = async () => {
    if (!blob) return;
    if ((await shareFile(blob, fileName)) !== "shared") return;
    onShared("system");
    onClose();
  };

  return (
    <dialog
      ref={dialog}
      aria-label={t("button")}
      className="surface-floating m-auto mb-0 max-h-[94dvh] w-full max-w-none overflow-y-auto rounded-t-[2rem] [scrollbar-width:none] px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-parchment backdrop:bg-background/75 md:mb-auto md:w-[26rem] md:rounded-[2rem]"
      style={{ animation: "sheet-up 420ms var(--ease-mystic) both" }}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        event.stopPropagation();
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex items-center justify-between">
        <h2 className="text-gilded font-display text-xl">{t("button")}</h2>
        <button
          type="button"
          aria-label={t("close")}
          className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full text-parchment/70"
          onClick={onClose}
        >
          <Icon name="close" className="h-6 w-6" />
        </button>
      </div>
      <Ornament className="mt-1" />

      <div className="mx-auto mt-4 flex aspect-[9/16] h-[min(32dvh,24rem)] items-center justify-center overflow-hidden rounded-2xl border border-gold/35 md:h-[min(46dvh,24rem)] bg-background/60 shadow-[0_0_50px_-12px_rgba(201,162,75,0.5)]">
        {blob ? (
          <CardPreview blob={blob} alt={t("preview")} />
        ) : card.status === "error" ? (
          <div className="px-4 text-center" role="alert">
            <p className="font-serif text-lg text-parchment/80 italic">{t("error")}</p>
            <button type="button" className="btn btn-ghost mt-3 px-4" onClick={onRetry}>
              {t("retry")}
            </button>
          </div>
        ) : (
          <p
            className="shimmer px-4 text-center font-serif text-lg text-gold/90 italic"
            role="status"
          >
            {t("making")}
          </p>
        )}
      </div>

      {blob && canShareFiles() ? (
        <button
          type="button"
          className="btn btn-primary mt-4 w-full"
          onClick={() => void openApps()}
        >
          {t("apps")}
        </button>
      ) : null}

      <div className="mt-4 grid grid-cols-3 gap-y-3 md:grid-cols-6">
        {shareTargets.map((target) => (
          <Action
            key={target}
            label={targetNames[target]}
            disabled={!blob}
            onClick={() => void openTarget(target)}
          >
            <BrandIcon name={target} className="h-5 w-5" />
          </Action>
        ))}
        <Action
          label={t("copy")}
          disabled={!blob}
          onClick={async () => {
            if (!blob) return;
            const copied = await copyImage(blob);
            setNotice(copied ? "copied" : "copyFailed");
            if (copied) onShared("copy");
          }}
        >
          <Icon name="copy" className="h-6 w-6" />
        </Action>
        <Action
          label={t("save")}
          disabled={!blob}
          onClick={() => {
            if (!blob) return;
            downloadImage(blob, `${fileName}.png`);
            setNotice("saved");
            onShared("download");
          }}
        >
          <Icon name="download" className="h-6 w-6" />
        </Action>
      </div>
      <p
        role="status"
        className="mt-3 min-h-6 text-center text-[0.9rem] leading-snug text-candle"
      >
        {notice ? t(notice) : null}
      </p>
    </dialog>
  );
}

function CardPreview({ blob, alt }: { blob: Blob; alt: string }) {
  const image = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const url = URL.createObjectURL(blob);
    if (image.current) image.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [blob]);

  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={image} alt={alt} className="h-full w-full object-cover" />;
}

function Action({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      className="group flex flex-col items-center gap-1.5 text-[0.72rem] text-parchment/80 disabled:opacity-40"
      onClick={onClick}
    >
      <span className="flex h-12 w-12 items-center justify-center rounded-full border border-gold/30 bg-background/45 text-gold transition-colors duration-300 group-enabled:group-hover:border-gold/70 group-enabled:group-hover:bg-velvet">
        {children}
      </span>
      {label}
    </button>
  );
}
