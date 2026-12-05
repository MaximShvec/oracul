/** Тонкая золотая линия с ромбом посередине — разделитель и обрамление заголовков. */
export function Ornament({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 240 12"
      preserveAspectRatio="none"
      className={`h-3 w-full text-gold ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ornament-fade" x1="0" x2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity="0" />
          <stop offset="0.5" stopColor="currentColor" stopOpacity="0.7" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M0 6h104M136 6h104" stroke="url(#ornament-fade)" strokeWidth="0.8" />
      <path
        d="M120 1.5 124.5 6 120 10.5 115.5 6z"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.9"
      />
      <circle cx="120" cy="6" r="1.2" fill="currentColor" />
      <circle cx="110" cy="6" r="0.8" fill="currentColor" opacity="0.7" />
      <circle cx="130" cy="6" r="0.8" fill="currentColor" opacity="0.7" />
    </svg>
  );
}
