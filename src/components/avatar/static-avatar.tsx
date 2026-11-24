import { characters } from "@/lib/shared";
import type { AvatarRendererProps } from "./types";

export function StaticAvatar({ characterId, poster }: AvatarRendererProps) {
  const name = characters[characterId].name;
  if (!poster) {
    return <div className="h-full w-full bg-velvet" role="img" aria-label={name} />;
  }
  return (
    // Постер с CDN, а не оптимизируемая картинка Next.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={poster}
      alt={name}
      className="avatar-breathe h-full w-full object-cover"
      draggable={false}
    />
  );
}
