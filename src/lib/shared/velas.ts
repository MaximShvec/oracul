import { z } from "zod";
import { COMPAT_COST } from "./compat";
import type { SpreadId } from "./tarot";

/** Стоимость действий в velas (FR-10.2). Разделы карты — natalSectionCost в ./natal. */
export const MESSAGE_COST = 1;

export const tarotCosts: Record<SpreadId, number> = {
  one_card: 1,
  three_cards: 3,
  love: 5,
  celtic_cross: 8,
};

export { COMPAT_COST };

/** Разовый подарок новому кошельку, сверх дневной нормы. */
export const SIGNUP_BONUS = 10;

/** Разовый подарок за сохранение аккаунта. */
export const ACCOUNT_SAVED_BONUS = 10;

export const INSUFFICIENT_FUNDS = "insufficient_funds";

/** Ключ сохранённого толкования: раздел карты или `compat:<партнёр>` у конкретного персонажа. */
export function readingKey(section: string, characterId: string): string {
  return `${section}@${characterId}`;
}

export const walletViewSchema = z.discriminatedUnion("enabled", [
  // Лимиты выключены или пользователь в LIMITS_ALLOWLIST: клиент ничего не показывает.
  z.object({ enabled: z.literal(false) }),
  z.object({
    enabled: z.literal(true),
    balance: z.number().int().nonnegative(),
    dailyNorm: z.number().int().positive(),
    resetsAt: z.iso.datetime(),
    /** Уже открытые толкования (readingKey): их повтор бесплатен. */
    owned: z.array(z.string()),
  }),
]);

export type WalletView = z.infer<typeof walletViewSchema>;
