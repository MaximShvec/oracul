export type BudgetLevel = "ok" | "warn" | "stop";

export function budgetLevel(spentUsd: number, budgetUsd: number): BudgetLevel {
  if (spentUsd >= budgetUsd) return "stop";
  if (spentUsd >= budgetUsd * 0.8) return "warn";
  return "ok";
}

const created = new Map<string, { day: string; count: number }>();

// Мобильные операторы Бразилии держат тысячи абонентов за одним IP (CGNAT), поэтому лимит
// мягкий. От перерасхода LLM защищают лимиты на пользователя и общий дневной бюджет.
export const ANON_ACCOUNTS_PER_IP = 30;

/** Не больше ANON_ACCOUNTS_PER_IP новых анонимных аккаунтов с одного IP за сутки UTC. */
export function allowAnonymousAccount(ip: string, now = new Date()): boolean {
  const day = now.toISOString().slice(0, 10);
  const current = created.get(ip);
  if (!current || current.day !== day) {
    if (created.size > 20_000) {
      for (const [key, entry] of created) if (entry.day !== day) created.delete(key);
    }
    created.set(ip, { day, count: 1 });
    return true;
  }
  if (current.count >= ANON_ACCOUNTS_PER_IP) return false;
  current.count += 1;
  return true;
}

/** Вход не удался (например, Supabase недоступен): попытка не должна съедать дневной лимит IP. */
export function releaseAnonymousAccount(ip: string, now = new Date()): void {
  const current = created.get(ip);
  if (!current || current.day !== now.toISOString().slice(0, 10)) return;
  current.count = Math.max(0, current.count - 1);
}

export function resetAnonymousAccounts(): void {
  created.clear();
}
