import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { profiles, wallets, walletTransactions } from "@/lib/db/schema";
import { localDate } from "@/lib/shared/daily";
import { SIGNUP_BONUS } from "@/lib/shared/velas";
import { nextMidnight } from "./day";

type Tx = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];

export type WalletOptions = { dailyNorm: number; now?: Date };

export type DebitResult = { ok: boolean; balance: number };

async function lockBalance(tx: Tx, userId: string): Promise<number> {
  const read = () =>
    tx
      .select({ balance: wallets.balance })
      .from(wallets)
      .where(eq(wallets.userId, userId))
      .for("update");
  const [existing] = await read();
  if (existing) return existing.balance;
  await tx.insert(wallets).values({ userId }).onConflictDoNothing();
  const [created] = await read();
  if (!created) throw new Error("wallet was not created");
  return created.balance;
}

async function setBalance(tx: Tx, userId: string, balance: number): Promise<void> {
  await tx
    .update(wallets)
    .set({ balance, updatedAt: new Date() })
    .where(eq(wallets.userId, userId));
}

/** false — операция с таким ref уже проведена. */
async function record(
  tx: Tx,
  entry: { userId: string; delta: number; reason: string; ref: string },
): Promise<boolean> {
  const rows = await tx
    .insert(walletTransactions)
    .values(entry)
    .onConflictDoNothing({ target: walletTransactions.ref })
    .returning({ id: walletTransactions.id });
  return rows.length > 0;
}

/**
 * Блокирует кошелёк и лениво проводит дневное начисление: баланс доводится до нормы,
 * а не складывается с ней. Дата начисления только растёт, поэтому смена часового пояса
 * туда и обратно не даёт вторую норму.
 */
async function openWallet(
  tx: Tx,
  userId: string,
  options: WalletOptions,
): Promise<{ balance: number; resetsAt: Date }> {
  const now = options.now ?? new Date();
  let balance = await lockBalance(tx, userId);
  const [profile] = await tx
    .select({ timezone: profiles.timezone, birthTz: profiles.birthTz })
    .from(profiles)
    .where(eq(profiles.id, userId))
    .limit(1);
  const zone = profile?.timezone ?? profile?.birthTz;
  const ref = `daily:${userId}:${localDate(now, zone)}`;
  const [granted] = await tx
    .select({ id: walletTransactions.id })
    .from(walletTransactions)
    .where(
      and(
        eq(walletTransactions.userId, userId),
        eq(walletTransactions.reason, "daily"),
        sql`${walletTransactions.ref} collate "C" >= ${ref}`,
      ),
    )
    .limit(1);

  if (!granted) {
    const delta = Math.max(0, options.dailyNorm - balance);
    if (await record(tx, { userId, delta, reason: "daily", ref })) balance += delta;
    const bonus = {
      userId,
      delta: SIGNUP_BONUS,
      reason: "signup",
      ref: `signup:${userId}`,
    };
    if (await record(tx, bonus)) balance += SIGNUP_BONUS;
    await setBalance(tx, userId, balance);
  }
  return { balance, resetsAt: nextMidnight(now, zone) };
}

async function isRecorded(tx: Tx, ref: string): Promise<boolean> {
  const rows = await tx
    .select({ id: walletTransactions.id })
    .from(walletTransactions)
    .where(eq(walletTransactions.ref, ref))
    .limit(1);
  return rows.length > 0;
}

export function readWallet(
  userId: string,
  options: WalletOptions,
): Promise<{ balance: number; resetsAt: Date }> {
  return getDb().transaction((tx) => openWallet(tx, userId, options));
}

/** Хватает ли velas. Уже оплаченный ref (повтор после обрыва) проходит при любом балансе. */
export function canAfford(
  userId: string,
  charge: { cost: number; ref?: string },
  options: WalletOptions,
): Promise<boolean> {
  return getDb().transaction(async (tx) => {
    const { balance } = await openWallet(tx, userId, options);
    if (balance >= charge.cost) return true;
    return charge.ref ? isRecorded(tx, charge.ref) : false;
  });
}

/** Списание. Повтор с тем же ref ничего не меняет и считается успешным. */
export function debit(
  userId: string,
  charge: { cost: number; reason: string; ref: string },
  options: WalletOptions,
): Promise<DebitResult> {
  return getDb().transaction(async (tx) => {
    const { balance } = await openWallet(tx, userId, options);
    if (await isRecorded(tx, charge.ref)) return { ok: true, balance };
    if (balance < charge.cost) return { ok: false, balance };
    const entry = {
      userId,
      delta: -charge.cost,
      reason: charge.reason,
      ref: charge.ref,
    };
    if (!(await record(tx, entry))) return { ok: true, balance };
    await setBalance(tx, userId, balance - charge.cost);
    return { ok: true, balance: balance - charge.cost };
  });
}

/** Начисление (реклама, бонусы, позже платежи). Повтор с тем же ref не удваивает сумму. */
export function credit(
  userId: string,
  amount: number,
  reason: string,
  ref: string,
  options: WalletOptions,
): Promise<number> {
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new Error("credit amount must be a positive integer");
  }
  return getDb().transaction(async (tx) => {
    const { balance } = await openWallet(tx, userId, options);
    if (!(await record(tx, { userId, delta: amount, reason, ref }))) return balance;
    await setBalance(tx, userId, balance + amount);
    return balance + amount;
  });
}
