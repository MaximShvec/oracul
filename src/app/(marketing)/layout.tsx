import type { ReactNode } from "react";
import { SkyBackdrop } from "@/components/scene/sky-backdrop";

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SkyBackdrop />
      {children}
    </>
  );
}
