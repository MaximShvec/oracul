import { describe, expect, it } from "vitest";
import { characterIds } from "@/lib/shared/profile";
import { leakedPrompt } from "@/lib/safety/filter";
import { MODES, buildChatContext, type ChatMode } from "./context";
import { createTagStream, parseEmotionTag } from "./tags";

const now = new Date("2026-11-24T12:00:00.000Z");

function sample(mode: ChatMode, characterId: "luna" | "dante") {
  return buildChatContext({
    characterId,
    mode,
    locale: "pt-BR",
    user: { name: "Ana", gender: "female", sign: "Touro" },
    memory: [{ key: "partner", value: "Pedro" }],
    summary: "Falamos de trabalho.",
    history: [{ role: "user", content: "Oi" }],
    modeData:
      mode === "general" || mode === "welcome"
        ? null
        : 'CARDS:\n- Position "agora": A Estrela',
    vars: {
      spread_name: "uma carta",
      question: "amor",
      section: "summary",
      partner_name: "Pedro",
      score: "72",
    },
    now,
  });
}

describe("buildChatContext", () => {
  it("держит статичную часть первой и одинаковой для одного режима", () => {
    const first = sample("general", "luna");
    const second = sample("general", "luna");
    expect(first.messages[0]?.role).toBe("system");
    expect(first.debug.staticPrefix).toBe(second.debug.staticPrefix);
    expect(first.debug.staticPrefix.startsWith("You are a character")).toBe(true);
    expect(first.messages[1]?.content).toContain("Ana");
    expect(first.messages[1]?.content).toContain("querida");
  });

  it.each(characterIds.flatMap((id) => MODES.map((mode) => [id, mode] as const)))(
    "снимок %s / %s",
    (characterId, mode) => {
      const built = sample(mode, characterId);
      expect({
        roles: built.messages.map((message) => message.role),
        staticPrefix: built.debug.staticPrefix,
      }).toMatchSnapshot();
    },
  );

  it("обрезает старую историю, но оставляет последнее сообщение", () => {
    const history = Array.from({ length: 40 }, (_, index) => ({
      role: index % 2 === 0 ? ("user" as const) : ("assistant" as const),
      content: `m${index} ${"x".repeat(400)}`,
    }));
    const built = buildChatContext({
      characterId: "dante",
      mode: "general",
      locale: "en",
      user: { name: "Leo", gender: "male", sign: null },
      memory: [],
      history,
      now,
    });
    expect(built.debug.dropped).toBeGreaterThan(0);
    expect(built.debug.historyChars).toBeLessThanOrEqual(3000 * 3.5 + 500);
    const last = built.messages.findLast((message) => message.role !== "system");
    expect(last?.content).toBe(`${history.at(-1)?.content}\n\n[[emotion:idle]]`);
    expect(built.messages[1]?.content).toContain("querido");
  });
});

describe("реплики чата", () => {
  const input = {
    characterId: "luna" as const,
    mode: "general" as const,
    locale: "pt-BR" as const,
    user: { name: "Alex", gender: "unspecified" as const, sign: "cancer" },
    memory: [],
    now,
  };

  it("возвращает эмоцию в прошлые ответы и напоминает правила перед ответом", () => {
    const { messages } = buildChatContext({
      ...input,
      history: [
        { role: "user", content: "Oi" },
        { role: "assistant", content: "Oi, meu bem.", emotion: "smile" },
        { role: "user", content: "Tudo bem?" },
      ],
    });
    expect(messages.at(-3)?.content).toBe("Oi, meu bem.\n\n[[emotion:smile]]");
    expect(messages.at(-2)).toEqual({ role: "user", content: "Tudo bem?" });
    expect(messages.at(-1)?.role).toBe("system");
    expect(messages.at(-1)?.content).toContain("Stay Luna");
    expect(leakedPrompt(messages.at(-1)?.content ?? "")).toBe(true);
  });

  it("не добавляет напоминание, когда человек ничего не написал", () => {
    const { messages } = buildChatContext({ ...input, history: [] });
    expect(messages.some((message) => message.content.includes("Stay Luna"))).toBe(false);
  });

  it("называет знак на языке ответа", () => {
    const { messages } = buildChatContext({ ...input, history: [] });
    expect(messages[1]?.content).toContain("Sun sign: Câncer");
  });
});

describe("emotion tags", () => {
  it("вырезает метки из готового текста", () => {
    const parsed = parseEmotionTag("Olá, meu bem. [[emotion:smile]]\n[[flag:sexual]]");
    expect(parsed.text).toBe("Olá, meu bem.");
    expect(parsed.emotion).toBe("smile");
    expect(parsed.flags).toEqual(["sexual"]);
  });

  it("не отдаёт разорванную метку, пока она не закрыта", () => {
    const stream = createTagStream();
    expect(stream.push("Vejo algo [[emo").text).toBe("Vejo algo ");
    expect(stream.push("tion:surp").text).toBe("");
    const last = stream.push("rise]]");
    expect(last.text).toBe("");
    expect(last.emotion).toBe("surprise");
    expect(stream.flush().text).toBe("");
  });
});
