type Point = { label: string; value: number };

type Props = {
  title: string;
  points: Point[];
  format: (value: number) => string;
};

/** Столбчатая диаграмма на inline SVG: без клиентского JS. */
export function BarChart({ title, points, format }: Props) {
  const width = 640;
  const height = 160;
  const max = Math.max(...points.map((point) => point.value), 0);
  const slot = width / Math.max(points.length, 1);
  const bar = Math.max(slot * 0.7, 2);
  const first = points[0];
  const last = points[points.length - 1];
  return (
    <figure className="rounded-control border border-gold/20 p-4">
      <figcaption className="flex items-baseline justify-between text-sm text-candle">
        <span>{title}</span>
        <span className="text-gold/70">max {format(max)}</span>
      </figcaption>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={title}
        className="mt-3 h-40 w-full"
        preserveAspectRatio="none"
      >
        {points.map((point, index) => {
          const barHeight = max > 0 ? (point.value / max) * (height - 4) : 0;
          return (
            <rect
              key={point.label}
              x={index * slot + (slot - bar) / 2}
              y={height - barHeight}
              width={bar}
              height={Math.max(barHeight, point.value > 0 ? 2 : 0)}
              rx={2}
              fill="#C9A24B"
            >
              <title>{`${point.label}: ${format(point.value)}`}</title>
            </rect>
          );
        })}
      </svg>
      <div className="mt-1 flex justify-between text-xs text-candle/70">
        <span>{first?.label}</span>
        <span>{last?.label}</span>
      </div>
    </figure>
  );
}

export function Breakdown({
  title,
  rows,
  format,
  empty,
}: {
  title: string;
  rows: { key: string; value: number }[];
  format: (value: number) => string;
  empty: string;
}) {
  const max = Math.max(...rows.map((row) => row.value), 0);
  return (
    <section className="rounded-control border border-gold/20 p-4">
      <h2 className="text-sm text-candle">{title}</h2>
      {rows.length === 0 ? <p className="mt-3 text-sm text-candle/60">{empty}</p> : null}
      <ul className="mt-3 space-y-2">
        {rows.map((row) => (
          <li key={row.key} className="text-sm">
            <div className="flex justify-between gap-3 text-candle">
              <span className="truncate">{row.key}</span>
              <span className="shrink-0 text-gold">{format(row.value)}</span>
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-velvet">
              <div
                className="h-1.5 rounded-full bg-gold"
                style={{ width: `${max > 0 ? (row.value / max) * 100 : 0}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
