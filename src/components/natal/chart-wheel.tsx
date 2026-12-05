import type { NatalChartView } from "@/lib/shared/natal";
import { separateLongitudes } from "@/lib/natal/text";

const SIGN_GLYPH = [
  "♈",
  "♉",
  "♊",
  "♋",
  "♌",
  "♍",
  "♎",
  "♏",
  "♐",
  "♑",
  "♒",
  "♓",
];

const BODY_GLYPH: Record<string, string> = {
  sun: "☉",
  moon: "☽",
  mercury: "☿",
  venus: "♀",
  mars: "♂",
  jupiter: "♃",
  saturn: "♄",
  uranus: "♅",
  neptune: "♆",
  pluto: "♇",
  north_node: "☊",
};

// VS15 просит текстовое начертание: иначе Android и Windows рисуют знаки цветными эмодзи.
const TEXT = "︎";
const GLYPH_FONT =
  '"Noto Sans Symbols 2", "Noto Sans Symbols", "Segoe UI Symbol", "DejaVu Sans", serif';

const ASPECT_COLOR: Record<string, string> = {
  conjunction: "#C9A24B",
  sextile: "#3FA7A3",
  trine: "#3FA7A3",
  square: "#E7A3A8",
  opposition: "#E7A3A8",
};

function point(longitude: number, ascendant: number, radius: number) {
  const angle = Math.PI + ((longitude - ascendant) * Math.PI) / 180;
  return {
    x: 180 + radius * Math.cos(angle),
    y: 180 - radius * Math.sin(angle),
  };
}

export function ChartWheel({ chart, label }: { chart: NatalChartView; label: string }) {
  const ascendant = chart.ascendant ?? 0;
  const planets = chart.bodies.filter((body) => BODY_GLYPH[body.id]);
  const placed = separateLongitudes(
    planets.map((body) => ({ id: body.id, longitude: body.longitude })),
  );
  const display = new Map(placed.map((item) => [item.id, item.longitude]));

  return (
    <svg
      viewBox="0 0 360 360"
      role="img"
      aria-label={label}
      className="mx-auto w-full max-w-[360px]"
    >
      <circle
        cx="180"
        cy="180"
        r="168"
        fill="none"
        stroke="#C9A24B"
        strokeOpacity="0.45"
      />
      <circle
        cx="180"
        cy="180"
        r="132"
        fill="none"
        stroke="#C9A24B"
        strokeOpacity="0.25"
      />
      <circle cx="180" cy="180" r="78" fill="none" stroke="#C9A24B" strokeOpacity="0.2" />
      {SIGN_GLYPH.map((glyph, index) => {
        const start = index * 30;
        const edge = point(start, ascendant, 132);
        const labelPoint = point(start + 15, ascendant, 150);
        return (
          <g key={glyph}>
            <line
              x1="180"
              y1="180"
              x2={edge.x}
              y2={edge.y}
              stroke="#C9A24B"
              strokeOpacity="0.18"
            />
            <text
              x={labelPoint.x}
              y={labelPoint.y}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="#D9B664"
              fontSize="15"
              fontFamily={GLYPH_FONT}
            >
              {glyph + TEXT}
            </text>
          </g>
        );
      })}
      {chart.houses.map((cusp, index) => {
        const outer = point(cusp, ascendant, 132);
        const inner = point(cusp, ascendant, 82);
        const number = point(cusp + 8, ascendant, 96);
        return (
          <g key={`house-${index + 1}`}>
            <line
              x1={inner.x}
              y1={inner.y}
              x2={outer.x}
              y2={outer.y}
              stroke="#F3B562"
              strokeOpacity={index === 0 || index === 9 ? 0.9 : 0.45}
            />
            <text
              x={number.x}
              y={number.y}
              textAnchor="middle"
              fill="#F3B562"
              fontSize="10"
              opacity="0.8"
            >
              {index + 1}
            </text>
          </g>
        );
      })}
      {chart.aspects.map((aspect) => {
        const from = planets.find((body) => body.id === aspect.a);
        const to = planets.find((body) => body.id === aspect.b);
        if (!from || !to) return null;
        const a = point(from.longitude, ascendant, 78);
        const b = point(to.longitude, ascendant, 78);
        return (
          <line
            key={`${aspect.a}-${aspect.type}-${aspect.b}`}
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            stroke={ASPECT_COLOR[aspect.type] ?? "#C9A24B"}
            strokeOpacity="0.8"
          />
        );
      })}
      {planets.map((body) => {
        const spot = point(display.get(body.id) ?? body.longitude, ascendant, 112);
        return (
          <text
            key={body.id}
            x={spot.x}
            y={spot.y}
            textAnchor="middle"
            dominantBaseline="middle"
            fill="#F1D99A"
            fontSize="15"
            fontFamily={GLYPH_FONT}
          >
            {BODY_GLYPH[body.id] + TEXT}
            {body.retrograde ? "ʳ" : ""}
          </text>
        );
      })}
    </svg>
  );
}
