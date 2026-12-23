"use client";

import { useTranslations } from "next-intl";
import { Icon } from "@/components/ui/icons";
import { useWallet } from "./use-wallet";

/**
 * Цена действия: свеча и число. Без лимитов, для бесплатных действий и уже открытых
 * толкований (reading — их readingKey) не показывается.
 */
export function VelaCost({
  cost,
  reading,
  className = "",
}: {
  cost: number;
  reading?: string;
  className?: string;
}) {
  const t = useTranslations("velas");
  const wallet = useWallet();
  if (!wallet || cost <= 0) return null;
  if (reading && wallet.owned.includes(reading)) return null;
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-0.5 font-sans text-[0.8rem] tracking-normal text-candle tabular-nums ${className}`}
    >
      <Icon name="candle" className="h-4 w-4" />
      <span aria-hidden>{cost}</span>
      <span className="sr-only">{t("count", { count: cost })}</span>
    </span>
  );
}
