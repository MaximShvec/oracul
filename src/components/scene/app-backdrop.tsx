"use client";

import { usePathname } from "next/navigation";
import { useAvatar } from "@/components/avatar/use-avatar";
import { SmokeAmbient } from "@/components/fx/smoke";
import { characterIdSchema } from "@/lib/shared";
import { Room } from "./room";

/** Фон приложения на широком экране: комната выбранного персонажа на всё окно. */
export function AppBackdrop() {
  const pathname = usePathname();
  const characterId = useAvatar((state) => state.characterId);
  const seeded = useAvatar((state) => state.seeded);
  // Пока персонаж не известен, комната не показана: иначе на миг видна чужая.
  const known = seeded || pathname === "/onboarding";
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 hidden overflow-hidden md:block"
    >
      {characterIdSchema.options.map((id) => (
        <div
          key={id}
          className={`absolute inset-0 transition-opacity duration-1000 ${
            known && id === characterId ? "opacity-100" : "opacity-0"
          }`}
        >
          <Room character={id} />
        </div>
      ))}
      <div
        className={`absolute inset-0 transition-opacity duration-1000 ${known ? "opacity-35" : "opacity-0"}`}
      >
        <SmokeAmbient />
      </div>
      <div className="scene-vignette" />
    </div>
  );
}
