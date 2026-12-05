import { assetUrl, type CharacterId } from "@/lib/shared";

const assets = process.env.NEXT_PUBLIC_ASSETS_URL ?? "";

// Кадрирование лица из постера idle (9:16): ширина кадра 240% диаметра медальона.
const faceTop: Record<CharacterId, string> = { luna: "-76%", dante: "-80%" };

/** Круглый портрет персонажа в золотой оправе. Размер задаёт className (h-*, w-*). */
export function Portrait({
  characterId,
  className = "h-12 w-12",
  ring = true,
}: {
  characterId: CharacterId;
  className?: string;
  ring?: boolean;
}) {
  const src = assets ? assetUrl(assets, `characters/${characterId}/v1/idle.jpg`) : null;
  return (
    <span
      aria-hidden
      className={`relative block shrink-0 overflow-hidden rounded-full bg-velvet ${
        ring
          ? "shadow-[0_0_0_1px_rgba(217,182,100,0.7),0_0_0_3px_rgba(14,11,31,0.9),0_0_0_4px_rgba(201,162,75,0.35),0_0_18px_rgba(201,162,75,0.35)]"
          : ""
      } ${className}`}
    >
      {src ? (
        // Постер с CDN, а не оптимизируемая картинка Next.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          draggable={false}
          className="absolute max-w-none"
          style={{ width: "240%", left: "-70%", top: faceTop[characterId] }}
        />
      ) : null}
    </span>
  );
}
