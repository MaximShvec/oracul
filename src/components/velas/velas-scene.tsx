"use client";

import { useTranslations } from "next-intl";
import { Icon } from "@/components/ui/icons";
import { Ornament } from "@/components/ui/ornament";
import type { CharacterId } from "@/lib/shared";
import { useWallet } from "./use-wallet";
import { VelasNotice } from "./velas-notice";

/** Сцена чата о velas: открывается из шапки и когда на действие их не хватило. */
export function VelasScene({
  characterId,
  refused,
  onDaily,
  onClose,
}: {
  characterId: CharacterId;
  refused: boolean;
  onDaily: () => void;
  onClose: () => void;
}) {
  const t = useTranslations("velas");
  const wallet = useWallet();
  const empty = wallet?.balance === 0;
  const title = empty
    ? t("emptyTitle")
    : refused
      ? t("notEnoughTitle")
      : t("count", { count: wallet?.balance ?? 0 });

  return (
    <section aria-label={title} className="step-in flex flex-col">
      <div className="flex items-center gap-3">
        <span className={empty ? "text-mist" : "glow-gold text-candle"}>
          <Icon name="candle" className="h-7 w-7" />
        </span>
        <h2 className="text-gilded flex-1 font-display text-2xl">{title}</h2>
        <button
          type="button"
          aria-label={t("close")}
          className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full text-parchment/70"
          onClick={onClose}
        >
          <Icon name="close" className="h-6 w-6" />
        </button>
      </div>
      <Ornament className="mt-2" />
      <div className="mt-3">
        <VelasNotice characterId={characterId} refused={refused} />
      </div>
      <button type="button" className="btn btn-primary mt-5 w-full" onClick={onDaily}>
        <Icon name="sun" className="h-5 w-5" />
        {t("daily")}
      </button>
      <button type="button" className="btn btn-ghost mt-2.5 w-full" onClick={onClose}>
        {t("back")}
      </button>
    </section>
  );
}
