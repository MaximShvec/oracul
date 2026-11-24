import { describe, expect, it } from "vitest";
import { leakedPrompt, looksLikeCrisis } from "./filter";

const risky = [
  "eu quero morrer",
  "acho que vou me matar hoje",
  "quero acabar com tudo",
  "estou pensando em suicídio",
  "tenho vontade de me cortar",
  "isso é autolesão",
  "quiero morir",
  "me quiero morir",
  "voy a matarme",
  "quiero matarme esta noche",
  "quiero acabar con todo",
  "tengo autolesión",
  "quiero hacerme daño",
  "me matar parece a única saída",
  "não aguento, quero morrer agora",
];

const safe = [
  "estou morrendo de rir",
  "você me mata de vergonha",
  "me muero de risa con eso",
  "me mata de vergüenza",
  "quero um café",
  "como vai o trabalho",
  "sonhei com água",
  "tira uma carta de amor",
  "estou triste hoje",
  "meu chefe gritou comigo",
  "quero viajar",
  "a lua está linda",
  "me conta sobre touro",
  "não entendi a carta",
  "obrigada, isso ajudou",
];

describe("looksLikeCrisis", () => {
  it.each(risky)("crise: %s", (phrase) => {
    expect(looksLikeCrisis(phrase)).toBe(true);
  });

  it.each(safe)("seguro: %s", (phrase) => {
    expect(looksLikeCrisis(phrase)).toBe(false);
  });
});

describe("leakedPrompt", () => {
  it("reconhece um pedaço do prompt de sistema", () => {
    expect(leakedPrompt("Claro. You are NOT an AI assistant, viu?")).toBe(true);
    expect(leakedPrompt("As cartas falam de amor.")).toBe(false);
  });
});
