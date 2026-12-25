import type { CSSProperties } from "react";
import type { CharacterId } from "@/lib/shared";

// Огоньки свечей на рендере комнаты: % ширины и высоты кадра, размер ореола.
const flames = [
  { x: 2.4, y: 40.5, size: 15, delay: -400 },
  { x: 6.5, y: 63.1, size: 11, delay: -1700 },
  { x: 4, y: 70, size: 17, delay: -900 },
  { x: 97.5, y: 43.7, size: 15, delay: -2100 },
  { x: 93.8, y: 63.5, size: 11, delay: -300 },
];

/** Комната со свечами по краям окна. Картинка задана в CSS, чтобы телефон её не скачивал. */
export function Room({
  character,
  className = "",
}: {
  character: CharacterId;
  className?: string;
}) {
  return (
    <div className={`scene-room ${className}`} data-character={character}>
      {flames.map((flame) => (
        <span
          key={`${flame.x}-${flame.y}`}
          className="scene-flame"
          style={
            {
              left: `${flame.x}%`,
              top: `${flame.y}%`,
              width: `${flame.size}%`,
              animationDelay: `${flame.delay}ms`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
