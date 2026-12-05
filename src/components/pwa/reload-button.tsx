"use client";

export function ReloadButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      className="btn btn-primary mt-8"
      onClick={() => {
        window.location.reload();
      }}
    >
      {label}
    </button>
  );
}
