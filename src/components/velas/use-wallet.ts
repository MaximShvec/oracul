import { useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/browser";
import { walletViewSchema, type WalletView } from "@/lib/shared/velas";

const walletKey = ["wallet"];

/** Кошелёк или null, когда лимитов нет и показывать нечего. */
export function useWallet(): Extract<WalletView, { enabled: true }> | null {
  const query = useQuery({
    queryKey: walletKey,
    queryFn: async () => {
      const response = await apiFetch("/api/v1/wallet");
      if (!response.ok) throw new Error("wallet");
      return walletViewSchema.parse(await response.json());
    },
  });
  return query.data?.enabled ? query.data : null;
}

export function useRefreshWallet(): () => void {
  const queryClient = useQueryClient();
  return useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: walletKey });
  }, [queryClient]);
}
