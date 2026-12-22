"use client";

import { useEffect, useState } from "react";
import { assetUrl, type CharacterId } from "@/lib/shared";

const assetsBase = process.env.NEXT_PUBLIC_ASSETS_URL ?? "";

function clipUrl(id: CharacterId, extension: "jpg" | "webm" | "mp4") {
  return assetUrl(assetsBase, `characters/${id}/v1/idle.${extension}`);
}

function wantsLightPage() {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } })
    .connection;
  return (
    connection?.saveData === true ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** Постер приходит с HTML, видео подключается после загрузки страницы и не мешает LCP. */
export function CharacterPortrait({
  id,
  alt,
  className = "",
}: {
  id: CharacterId;
  alt: string;
  className?: string;
}) {
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!assetsBase || wantsLightPage()) return;
    const start = () => setPlaying(true);
    if (document.readyState === "complete") {
      const timer = window.setTimeout(start, 0);
      return () => window.clearTimeout(timer);
    }
    window.addEventListener("load", start, { once: true });
    return () => window.removeEventListener("load", start);
  }, []);

  return (
    <div
      className={`relative aspect-[9/15] shrink-0 overflow-hidden rounded-t-full bg-velvet shadow-[0_0_0_1px_rgba(217,182,100,0.55),0_0_0_6px_rgba(14,11,31,0.85),0_0_0_7px_rgba(201,162,75,0.25),0_30px_60px_-20px_rgba(0,0,0,0.9)] ${className}`}
    >
      {assetsBase ? (
        // Постер с CDN, а не оптимизируемая картинка Next.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={clipUrl(id, "jpg")}
          alt={alt}
          width={720}
          height={1280}
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : null}
      {playing ? (
        <video
          className="absolute inset-0 h-full w-full object-cover"
          autoPlay
          muted
          loop
          playsInline
          aria-hidden
        >
          <source src={clipUrl(id, "webm")} type="video/webm" />
          <source src={clipUrl(id, "mp4")} type="video/mp4" />
        </video>
      ) : null}
    </div>
  );
}
