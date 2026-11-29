// Служебные блоки MODE DATA, которые route handlers подставляют в контекст чата.
// Тексты промптов живут только здесь.

export function natalMissingData(missing: readonly string[]): string {
  return `BIRTH DATA missing: ${missing.join(", ")}. Ask gently for the missing birth date or city and point to the chart page. Do not invent positions. Max 70 words.`;
}

export function natalChatShape(chartData: string): string {
  return `${chartData}\n\nCHAT SHAPE: 40–80 words. Name only the Sun, the Moon and the Ascendant. If the birth time is unknown, skip the Ascendant and say the hour would reveal it. Invite the user to open the full chart. Do not write the long section reading.`;
}

export const compatibilityNotComputed =
  "No synastry was computed in this chat. Do not invent a percentage or aspects. Invite the user to open the compatibility screen. Max 40 words.";
