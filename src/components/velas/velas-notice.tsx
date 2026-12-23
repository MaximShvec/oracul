"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import type { CharacterId } from "@/lib/shared";
import { useRefreshWallet, useWallet } from "./use-wallet";

function ResetTimer({ resetsAt }: { resetsAt: string }) {
  const t = useTranslations("velas");
  const refresh = useRefreshWallet();
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    const target = new Date(resetsAt).getTime();
    const tick = () => {
      const next = target - Date.now();
      setLeft(Math.max(0, next));
      if (next <= 0) refresh();
    };
    tick();
    const timer = window.setInterval(tick, 20_000);
    return () => window.clearInterval(timer);
  }, [refresh, resetsAt]);

  if (left === null) return null;
  const minutes = Math.ceil(left / 60_000);
  return (
    <p className="text-[0.9rem] text-candle tabular-nums">
      {t("resetIn", { hours: Math.floor(minutes / 60), minutes: minutes % 60 })}
    </p>
  );
}

/** Реплика персонажа о velas и время до новых. refused — действие только что не прошло. */
export function VelasNotice({
  characterId,
  refused,
}: {
  characterId: CharacterId;
  refused: boolean;
}) {
  const t = useTranslations("velas");
  const wallet = useWallet();
  if (!wallet) return null;
  const empty = wallet.balance === 0;
  const text = empty
    ? t(characterId === "dante" ? "emptyDante" : "emptyLuna")
    : refused
      ? t("notEnough", { count: wallet.balance })
      : t("info", { norm: wallet.dailyNorm });
  return (
    <div className="space-y-2.5">
      <p className="font-serif text-[1.3rem] leading-snug text-parchment italic">
        {text}
      </p>
      {wallet.balance < wallet.dailyNorm ? (
        <ResetTimer resetsAt={wallet.resetsAt} />
      ) : null}
    </div>
  );
}
