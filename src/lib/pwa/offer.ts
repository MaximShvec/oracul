import { track } from "@/lib/analytics/client";
import { installPlatform, shouldOfferInstall } from "./install-policy";
import { readDismissedAt } from "./storage";
import { usePwa } from "./store";

function isStandalone(): boolean {
  const navigatorStandalone = (navigator as Navigator & { standalone?: boolean })
    .standalone;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    navigatorStandalone === true
  );
}

/** Решает, пора ли показать приглашение установить PWA (FR-1.10). Вызывается из событий, не из рендера. */
export function maybeOfferInstall(): void {
  const state = usePwa.getState();
  if (state.offered) return;
  const platform = installPlatform({
    userAgent: navigator.userAgent,
    maxTouchPoints: navigator.maxTouchPoints,
    hasDeferredPrompt: state.deferred !== null,
  });
  if (platform === "none") return;
  const offer = shouldOfferInstall({
    messages: state.messages,
    spreads: state.spreads,
    standalone: isStandalone(),
    installed: state.installed,
    dismissedAt: readDismissedAt(),
    now: Date.now(),
  });
  if (!offer) return;
  state.setOffer(platform);
  track("pwa_prompt_shown", { platform });
}
