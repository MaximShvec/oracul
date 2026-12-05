import type { ReactNode } from "react";

/** Заголовок блока внутри экрана: малые капители с золотой чертой. */
export function SectionTitle({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <h2 className={`flex items-center gap-3 ${className}`}>
      <span className="font-display text-[0.7rem] tracking-[0.32em] text-gold/80 uppercase">
        {children}
      </span>
      <span
        aria-hidden
        className="h-px flex-1 bg-gradient-to-r from-gold/30 to-transparent"
      />
    </h2>
  );
}
