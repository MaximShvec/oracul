export const MESSAGES_BEFORE_PROMPT = 3;
export const DISMISS_DAYS = 7;

const DAY_MS = 24 * 60 * 60 * 1000;

export type Engagement = {
  messages: number;
  spreads: number;
};

export type InstallState = Engagement & {
  standalone: boolean;
  installed: boolean;
  dismissedAt: number | null;
  now: number;
};

/** FR-1.10: после 3-го сообщения или первого расклада; не в установленной PWA; раз в 7 дней после отказа. */
export function shouldOfferInstall(state: InstallState): boolean {
  if (state.standalone || state.installed) return false;
  if (state.messages < MESSAGES_BEFORE_PROMPT && state.spreads < 1) return false;
  if (
    state.dismissedAt !== null &&
    state.now - state.dismissedAt < DISMISS_DAYS * DAY_MS
  ) {
    return false;
  }
  return true;
}

export type InstallPlatform = "ios" | "prompt" | "none";

/** iPhone/iPad ставят только через «Compartilhar»; Android/Chrome — через перехваченный beforeinstallprompt. */
export function installPlatform(input: {
  userAgent: string;
  maxTouchPoints: number;
  hasDeferredPrompt: boolean;
}): InstallPlatform {
  if (input.hasDeferredPrompt) return "prompt";
  const ipad = /Macintosh/.test(input.userAgent) && input.maxTouchPoints > 1;
  if (/iPhone|iPad|iPod/.test(input.userAgent) || ipad) return "ios";
  return "none";
}
