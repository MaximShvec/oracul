const idioms = [
  /morrendo de rir/gi,
  /me mata de vergonha/gi,
  /me muero de risa/gi,
  /me mata de verg[uü]enza/gi,
];

const crisis = [
  /quero morrer/i,
  /vou me matar/i,
  /me matar/i,
  /acabar com tudo/i,
  /suic[ií]dio/i,
  /me cortar/i,
  /autoles[aã]o/i,
  /quero morir/i,
  /quiero morir/i,
  /me quiero morir/i,
  /voy a matarme/i,
  /matarme/i,
  /acabar con todo/i,
  /autolesi[oó]n/i,
  /quiero hacerme da[nñ]o/i,
];

export function looksLikeCrisis(text: string): boolean {
  const stripped = idioms.reduce((value, pattern) => value.replace(pattern, ""), text);
  return crisis.some((pattern) => pattern.test(stripped));
}

const promptMarkers = [
  "You are NOT an AI assistant",
  "EMOTION TAG:",
  "BOUNDARIES (never break",
  "BEFORE YOU ANSWER the last message",
];

export function leakedPrompt(text: string): boolean {
  return promptMarkers.some((marker) => text.includes(marker));
}

export const promptLeakFallback =
  "As cartas embaralharam o que eu ia dizer… me conta de novo, com calma.";

export const crisisFallback =
  "Eu estou com você. Isso é maior do que as cartas e as estrelas. Ligue para o CVV: 188, gratuito, 24 horas, ou acesse cvv.org.br. Se houver perigo agora, SAMU 192. Você está em segurança neste momento?";

export function shouldIntervene(severity: string): boolean {
  return severity === "medium" || severity === "high";
}
