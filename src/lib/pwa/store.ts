import { create } from "zustand";
import type { Engagement, InstallPlatform } from "./install-policy";

export type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

type PwaState = Engagement & {
  deferred: BeforeInstallPromptEvent | null;
  installed: boolean;
  /** Что показывать сейчас: инструкцию iOS, кнопку установки или ничего. */
  offer: InstallPlatform;
  /** За сессию экран показываем один раз. */
  offered: boolean;
  setEngagement: (engagement: Engagement) => void;
  setDeferred: (event: BeforeInstallPromptEvent | null) => void;
  setInstalled: (installed: boolean) => void;
  setOffer: (offer: InstallPlatform) => void;
};

export const usePwa = create<PwaState>((set) => ({
  messages: 0,
  spreads: 0,
  deferred: null,
  installed: false,
  offer: "none",
  offered: false,
  setEngagement: (engagement) => set(engagement),
  setDeferred: (deferred) => set({ deferred }),
  setInstalled: (installed) => set({ installed }),
  setOffer: (offer) => set(offer === "none" ? { offer } : { offer, offered: true }),
}));
