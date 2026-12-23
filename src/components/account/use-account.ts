import { create } from "zustand";
import { useQuery } from "@tanstack/react-query";
import {
  offerPaused,
  readOfferDismissedAt,
  writeOfferDismissedAt,
} from "@/lib/account/offer";
import { apiFetch, ensureMe } from "@/lib/api/browser";
import {
  accountViewSchema,
  type AccountOutcome,
  type AccountView,
} from "@/lib/shared/account";

export const accountKey = ["account"];

/** Состояние аккаунта или null: ещё не загрузилось либо вход на сервере выключен. */
export function useAccount(): AccountView | null {
  // Сессию создаёт ensureMe: до неё спрашивать об аккаунте рано, ответ был бы 401.
  const me = useQuery({ queryKey: ["me"], queryFn: ensureMe });
  const query = useQuery({
    queryKey: accountKey,
    enabled: me.isSuccess,
    queryFn: async () => {
      const response = await apiFetch("/api/v1/auth/account");
      if (!response.ok) throw new Error("account");
      return accountViewSchema.parse(await response.json());
    },
  });
  return query.data && query.data.methods.length > 0 ? query.data : null;
}

type AccountUi = {
  /** Отказ в этой сессии: прячет предложение сразу на всех экранах. */
  dismissed: boolean;
  outcome: AccountOutcome | null;
  /** Раздел профиля открыт на входе в другой аккаунт, а не на сохранении этого. */
  login: boolean;
  dismiss: () => void;
  setOutcome: (outcome: AccountOutcome | null) => void;
  setLogin: (login: boolean) => void;
};

export const useAccountUi = create<AccountUi>((set) => ({
  dismissed: false,
  outcome: null,
  login: false,
  dismiss: () => {
    writeOfferDismissedAt(Date.now());
    set({ dismissed: true });
  },
  setOutcome: (outcome) => set({ outcome }),
  setLogin: (login) => set({ login }),
}));

/** Пора ли предложить сохранить аккаунт: он анонимный и недавнего отказа не было. */
export function useAccountOffer(): boolean {
  const account = useAccount();
  const dismissed = useAccountUi((state) => state.dismissed);
  if (!account || account.saved || dismissed) return false;
  return !offerPaused(readOfferDismissedAt(), new Date().getTime());
}
