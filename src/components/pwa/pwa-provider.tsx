"use client";

import { useEffect, type ReactNode } from "react";
import { SerwistProvider } from "@serwist/turbopack/react";
import { track } from "@/lib/analytics/client";
import { apiFetch } from "@/lib/api/browser";
import { maybeOfferInstall } from "@/lib/pwa/offer";
import { readEngagement, readInstalled, writeInstalled } from "@/lib/pwa/storage";
import { usePwa, type BeforeInstallPromptEvent } from "@/lib/pwa/store";
import { InstallPrompt } from "./install-prompt";
import { UpdateToast } from "./update-toast";

export function PwaProvider({ children }: { children: ReactNode }) {
  const setEngagement = usePwa((state) => state.setEngagement);
  const setDeferred = usePwa((state) => state.setDeferred);
  const setInstalled = usePwa((state) => state.setInstalled);

  useEffect(() => {
    setEngagement(readEngagement());
    setInstalled(readInstalled());
    maybeOfferInstall();
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setDeferred(event as BeforeInstallPromptEvent);
      maybeOfferInstall();
    };
    const onInstalled = () => {
      writeInstalled();
      setInstalled(true);
      setDeferred(null);
      track("pwa_installed");
      void apiFetch("/api/v1/me", {
        method: "PATCH",
        body: JSON.stringify({ pwaInstalled: true }),
      }).catch(() => undefined);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, [setEngagement, setDeferred, setInstalled]);

  return (
    <SerwistProvider
      swUrl="/serwist/sw.js"
      disable={process.env.NODE_ENV !== "production"}
      reloadOnOnline={false}
    >
      {children}
      <UpdateToast />
      <InstallPrompt />
    </SerwistProvider>
  );
}
