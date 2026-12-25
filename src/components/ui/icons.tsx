import type { ReactNode } from "react";

export type IconName =
  | "orb"
  | "cards"
  | "moon"
  | "wheel"
  | "sigil"
  | "rings"
  | "sun"
  | "star"
  | "send"
  | "close"
  | "back"
  | "chevronDown"
  | "share"
  | "copy"
  | "download"
  | "plus"
  | "feather"
  | "candle";

const paths: Record<IconName, ReactNode> = {
  orb: (
    <>
      <circle cx="12" cy="10.5" r="6.5" />
      <path d="M9 8.6a3.2 3.2 0 0 1 2.8-2" />
      <path d="M7.6 19.5h8.8M9.2 16.6l-1 2.9M14.8 16.6l1 2.9" />
    </>
  ),
  cards: (
    <>
      <rect
        x="4.6"
        y="5.2"
        width="8.6"
        height="13.6"
        rx="1.4"
        transform="rotate(-9 8.9 12)"
      />
      <rect
        x="10.6"
        y="4.6"
        width="8.6"
        height="13.6"
        rx="1.4"
        transform="rotate(8 14.9 11.4)"
      />
      <path d="m15 9.2.55 1.25 1.3.2-.95.9.25 1.3-1.15-.62-1.15.62.25-1.3-.95-.9 1.3-.2z" />
    </>
  ),
  moon: (
    <>
      <path d="M14.8 4.6a7.6 7.6 0 1 0 4.6 12.8 6.2 6.2 0 0 1-4.6-12.8z" />
      <path d="m18.6 3.8.4 1 1 .4-1 .4-.4 1-.4-1-1-.4 1-.4zM20.3 9.6l.25.6.6.25-.6.25-.25.6-.25-.6-.6-.25.6-.25z" />
    </>
  ),
  wheel: (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="3" />
      <path d="M12 4v5M12 15v5M5.1 8l4.3 2.5M14.6 13.5l4.3 2.5M5.1 16l4.3-2.5M14.6 10.5 18.9 8" />
    </>
  ),
  sigil: (
    <>
      <circle cx="12" cy="9" r="3.4" />
      <path d="M5.6 19.6a6.4 6.4 0 0 1 12.8 0" />
      <path d="m12 2.4.35.85.85.35-.85.35-.35.85-.35-.85-.85-.35.85-.35z" />
    </>
  ),
  rings: (
    <>
      <circle cx="9.2" cy="12" r="5" />
      <circle cx="14.8" cy="12" r="5" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="3.6" />
      <path d="M12 3.5v2.4M12 18.1v2.4M3.5 12h2.4M18.1 12h2.4M6 6l1.7 1.7M16.3 16.3 18 18M6 18l1.7-1.7M16.3 7.7 18 6" />
    </>
  ),
  star: <path d="m12 3.6 2.5 5.1 5.6.8-4 3.9 1 5.6L12 16.4 7 19l1-5.6-4-3.9 5.5-.8z" />,
  send: (
    <>
      <path d="M4.5 12h14" />
      <path d="m13 6.5 5.5 5.5-5.5 5.5" />
    </>
  ),
  close: <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />,
  back: <path d="M14.5 5.5 8 12l6.5 6.5" />,
  chevronDown: <path d="m6 9.5 6 6 6-6" />,
  share: (
    <>
      <path d="M12 3.8v11M8 7.6l4-3.8 4 3.8" />
      <path d="M7 11H6a1.5 1.5 0 0 0-1.5 1.5v6A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5v-6A1.5 1.5 0 0 0 18 11h-1" />
    </>
  ),
  copy: (
    <>
      <rect x="9" y="9" width="10.5" height="10.5" rx="1.8" />
      <path d="M15 6.2A1.7 1.7 0 0 0 13.3 4.5H6.2a1.7 1.7 0 0 0-1.7 1.7v7.1A1.7 1.7 0 0 0 6.2 15" />
    </>
  ),
  download: (
    <>
      <path d="M12 4v10.5M8 10.8l4 3.9 4-3.9" />
      <path d="M4.5 16.5v1.8a1.7 1.7 0 0 0 1.7 1.7h11.6a1.7 1.7 0 0 0 1.7-1.7v-1.8" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  feather: (
    <>
      <path d="M19.5 4.5c-6 0-11 4.5-11 11v4" />
      <path d="M8.5 15.5c4.5 0 9-3.5 11-11M8.5 11.5h5" />
    </>
  ),
  candle: (
    <>
      <path d="M12 2.8c1.7 2 2.5 3.1 2.5 4.4a2.5 2.5 0 0 1-5 0c0-1.3.8-2.4 2.5-4.4z" />
      <path d="M12 9.7v2.1M9 11.8h6v7.4H9zM6.5 19.2h11" />
    </>
  ),
};

export function Icon({
  name,
  className = "h-6 w-6",
  strokeWidth = 1.4,
}: {
  name: IconName;
  className?: string;
  strokeWidth?: number;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}
