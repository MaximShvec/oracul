const C = 300;

// Округление держит разметку сервера и браузера одинаковой.
const at = (degrees: number, radius: number) => {
  const angle = (degrees * Math.PI) / 180;
  return [
    (C + radius * Math.cos(angle)).toFixed(2),
    (C + radius * Math.sin(angle)).toFixed(2),
  ] as const;
};

const spoke = (degrees: number, from: number, to: number) =>
  `M${at(degrees, from).join(" ")}L${at(degrees, to).join(" ")}`;

const steps = (count: number) => Array.from({ length: count }, (_, i) => i);

const minorTicks = steps(180)
  .map((i) => spoke(i * 2, 288, i % 5 === 0 ? 276 : 282))
  .join("");
const houses = steps(12)
  .map((i) => spoke(i * 30, 200, 270))
  .join("");
const star = `M${steps(12)
  .map((i) => at(i * 150, 200).join(" "))
  .join("L")}Z`;

/** Серп фазы луны: терминатор — половина эллипса. */
function moonPath(phase: number) {
  const r = 13;
  const waxing = phase < 0.5;
  const bend = Math.cos(phase * 2 * Math.PI);
  const rx = Math.abs(bend * r).toFixed(2);
  const outer = waxing ? 1 : 0;
  const inner = bend > 0 === waxing ? 0 : 1;
  return `M0 ${-r}A${r} ${r} 0 0 ${outer} 0 ${r}A${rx} ${r} 0 0 ${inner} 0 ${-r}Z`;
}

/** Золотая астролябия с фазами луны: медленно вращается за портретами. */
export function Astrolabe({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 600 600"
      fill="none"
      stroke="#d9b664"
      className={`pointer-events-none ${className}`}
    >
      <g className="scene-orbit">
        <circle cx={C} cy={C} r="296" strokeOpacity="0.55" />
        <circle cx={C} cy={C} r="289" strokeOpacity="0.3" />
        <circle cx={C} cy={C} r="270" strokeOpacity="0.5" />
        <path d={minorTicks} strokeOpacity="0.5" />
        <path d={houses} strokeOpacity="0.28" />
        {steps(12).map((i) => {
          const [x, y] = at(i * 30 + 15, 235);
          return (
            <g key={i} transform={`translate(${x} ${y}) rotate(${i * 30 + 105})`}>
              <circle r="13" strokeOpacity="0.55" />
              {i === 0 ? null : (
                <path
                  d={moonPath(i / 12)}
                  fill="#f1d99a"
                  fillOpacity="0.75"
                  stroke="none"
                />
              )}
            </g>
          );
        })}
      </g>
      <g className="scene-orbit-back">
        <circle cx={C} cy={C} r="200" strokeOpacity="0.5" />
        <path d={star} strokeOpacity="0.3" />
        <circle cx={C} cy={C} r="108" strokeOpacity="0.35" strokeDasharray="1 7" />
      </g>
    </svg>
  );
}
