export const shareTargets = ["whatsapp", "telegram", "facebook", "x"] as const;
export type ShareTarget = (typeof shareTargets)[number];

/** Ссылка «отправить» соцсети. Уходят только общая фраза и адрес сайта, без личного текста карточки. */
export function shareLink(target: ShareTarget, text: string, url: string): string {
  const encodedText = encodeURIComponent(text);
  const encodedUrl = encodeURIComponent(url);
  switch (target) {
    case "whatsapp":
      return `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`;
    case "telegram":
      return `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`;
    case "facebook":
      return `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;
    case "x":
      return `https://x.com/intent/post?text=${encodedText}&url=${encodedUrl}`;
  }
}
