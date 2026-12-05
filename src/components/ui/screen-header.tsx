import type { ReactNode } from "react";

/** Шапка раздела: малый титул бренда, крупный золочёный заголовок, вводная фраза. */
export function ScreenHeader({
  eyebrow,
  title,
  lead,
  aside,
}: {
  eyebrow: string;
  title: string;
  lead?: string;
  aside?: ReactNode;
}) {
  return (
    <header className="step-in relative pt-[max(2rem,env(safe-area-inset-top))]">
      <div className="flex items-center gap-3">
        <span className="h-px w-6 bg-gradient-to-r from-transparent to-gold/60" />
        <p className="font-display text-[0.68rem] tracking-[0.4em] text-gold/75 uppercase">
          {eyebrow}
        </p>
        <span className="h-px flex-1 bg-gradient-to-r from-gold/40 to-transparent" />
        {aside}
      </div>
      <h1 className="text-gilded mt-4 font-display text-[2.15rem] leading-[1.1]">
        {title}
      </h1>
      {lead ? (
        <p className="mt-3 max-w-sm font-serif text-xl leading-snug text-parchment/75 italic">
          {lead}
        </p>
      ) : null}
    </header>
  );
}
