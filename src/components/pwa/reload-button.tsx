"use client";

export function ReloadButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      className="mt-8 min-h-12 rounded-full border border-gold/40 bg-bordeaux px-6 text-gold"
      onClick={() => {
        window.location.reload();
      }}
    >
      {label}
    </button>
  );
}
