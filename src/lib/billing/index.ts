import "server-only";

export type SpendKind = "message" | "tarot" | "chart" | "compat" | "voice";

export type BillingDecision = { ok: true } | { ok: false; code: string; message: string };

// Заглушка до шага 3.7: всё разрешено, ничего не списывается.
export const billing = {
  canSpend(userId: string, kind: SpendKind): Promise<BillingDecision> {
    void userId;
    void kind;
    return Promise.resolve({ ok: true });
  },
  spend(userId: string, kind: SpendKind, costUsd: number): Promise<void> {
    void userId;
    void kind;
    void costUsd;
    return Promise.resolve();
  },
};
