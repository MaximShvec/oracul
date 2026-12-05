/** Мерцающая свеча с подписью: ожидание сети, загрузка данных. */
export function Loader({ text, className = "" }: { text: string; className?: string }) {
  return (
    <div
      role="status"
      className={`flex flex-col items-center gap-4 text-center ${className}`}
    >
      <svg viewBox="0 0 24 40" className="h-12 w-7" aria-hidden="true">
        <defs>
          <radialGradient id="loader-flame" cx="50%" cy="70%" r="60%">
            <stop offset="0" stopColor="#fff4d6" />
            <stop offset="0.45" stopColor="#f3b562" />
            <stop offset="1" stopColor="#c9a24b" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle
          cx="12"
          cy="12"
          r="10"
          fill="#f3b562"
          opacity="0.12"
          className="shimmer"
        />
        <path
          d="M12 3c2.6 3.2 4 5.6 4 8a4 4 0 0 1-8 0c0-2.4 1.4-4.8 4-8z"
          fill="url(#loader-flame)"
          style={{
            transformOrigin: "12px 15px",
            animation: "candle-flicker 1.4s ease-in-out infinite",
          }}
        />
        <path d="M12 15v3" stroke="#3a2a1a" strokeWidth="1" />
        <rect x="8" y="18" width="8" height="19" rx="1.5" fill="#eadfc8" opacity="0.85" />
      </svg>
      <p className="max-w-xs font-serif text-xl text-parchment/80 italic">{text}</p>
    </div>
  );
}
