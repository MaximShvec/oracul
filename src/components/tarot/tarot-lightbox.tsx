"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Icon } from "@/components/ui/icons";
import type { DrawnCardView } from "@/lib/shared/tarot";
import { CardPlate } from "./card-plate";
import { cardFaceUrl } from "./preload";

export type CardFocus = { card: DrawnCardView; origin: DOMRect | null };

const MOVE_MS = 520;

/** Карта «вылетает» из расклада на весь экран и возвращается обратно при закрытии. */
export function TarotLightbox({
  focus,
  onClose,
}: {
  focus: CardFocus;
  onClose: () => void;
}) {
  const t = useTranslations("tarot");
  const frame = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [sharp, setSharp] = useState(false);
  const { card, origin } = focus;

  const fromOrigin = (): string | null => {
    const element = frame.current;
    if (!element || !origin) return null;
    const final = element.getBoundingClientRect();
    if (final.width === 0) return null;
    const dx = origin.left + origin.width / 2 - (final.left + final.width / 2);
    const dy = origin.top + origin.height / 2 - (final.top + final.height / 2);
    return `translate(${dx}px, ${dy}px) scale(${origin.width / final.width})`;
  };

  useLayoutEffect(() => {
    const element = frame.current;
    if (!element) return;
    const start = fromOrigin();
    if (start) {
      element.style.transition = "none";
      element.style.transform = start;
    }
    const id = requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        element.style.transition = `transform ${MOVE_MS}ms cubic-bezier(0.22, 0.8, 0.24, 1)`;
        element.style.transform = "";
        setOpen(true);
      }),
    );
    return () => cancelAnimationFrame(id);
    // Анимация открытия — один раз на карту.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const close = () => {
    if (closing) return;
    setClosing(true);
    setOpen(false);
    const element = frame.current;
    const end = fromOrigin();
    if (element && end) element.style.transform = end;
    window.setTimeout(onClose, end ? MOVE_MS - 60 : 200);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center px-8"
      role="dialog"
      aria-modal="true"
      aria-label={card.name}
    >
      <button
        type="button"
        aria-label={t("close")}
        onClick={close}
        className="absolute inset-0 transition-opacity duration-500"
        style={{
          opacity: open ? 1 : 0,
          background:
            "radial-gradient(90% 70% at 50% 45%, rgba(42,23,69,0.92), rgba(14,11,31,0.97))",
          backdropFilter: "blur(10px)",
          WebkitBackdropFilter: "blur(10px)",
        }}
      />
      <button
        type="button"
        aria-label={t("close")}
        onClick={close}
        className="absolute top-[max(1rem,env(safe-area-inset-top))] right-4 flex h-11 w-11 items-center justify-center rounded-full text-parchment/80 transition-opacity duration-500"
        style={{ opacity: open ? 1 : 0 }}
      >
        <Icon name="close" className="h-6 w-6" />
      </button>
      <div
        ref={frame}
        className="relative aspect-[4/7] h-[min(64dvh,32rem)] will-change-transform"
        onClick={close}
      >
        <div
          className="absolute inset-0 overflow-hidden rounded-2xl shadow-[0_0_0_1px_rgba(217,182,100,0.7),0_0_60px_-10px_rgba(201,162,75,0.55)]"
          style={card.reversed ? { transform: "rotate(180deg)" } : undefined}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={cardFaceUrl(card.cardId)}
            alt={card.name}
            className="h-full w-full object-cover"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={cardFaceUrl(card.cardId, 2)}
            alt=""
            onLoad={() => setSharp(true)}
            className="absolute inset-0 h-full w-full object-cover transition-opacity duration-500"
            style={{ opacity: sharp ? 1 : 0 }}
          />
          <span className="card-patina" />
        </div>
        <CardPlate name={card.name} reversed={card.reversed} />
      </div>
      <div
        className="relative mt-6 text-center transition-all duration-500"
        style={{ opacity: open ? 1 : 0, transform: open ? "none" : "translateY(10px)" }}
      >
        <p className="font-serif text-xl text-parchment/80 italic">
          {card.positionName}
          {card.reversed ? ` · ${t("reversed")}` : ""}
        </p>
      </div>
    </div>
  );
}
