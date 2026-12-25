"use client";

import { useLinkStatus } from "next/link";
import { createPortal } from "react-dom";
import { Preloader } from "./preloader";

/** Внутри ссылки в приложение: закрывает экран сразу после нажатия, пока грузится код чата. */
export function EntryPreloader({ brand, text }: { brand: string; text: string }) {
  const { pending } = useLinkStatus();
  if (!pending) return null;
  return createPortal(
    <Preloader brand={brand} text={text} className="preloader-enter" />,
    document.body,
  );
}
