import { maybeOfferInstall } from "./offer";
import { bumpEngagement } from "./storage";
import { usePwa } from "./store";

/** Учитывает действия, после которых можно предложить установку (FR-1.10). */
export function recordEngagement(kind: "messages" | "spreads"): void {
  usePwa.getState().setEngagement(bumpEngagement(kind));
  maybeOfferInstall();
}
