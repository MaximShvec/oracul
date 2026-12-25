import { beforeEach, describe, expect, it } from "vitest";
import { useAvatar, visibleState } from "./use-avatar";

beforeEach(() => {
  useAvatar.setState({
    characterId: "luna",
    seeded: false,
    state: "idle",
    emotion: null,
  });
});

describe("useAvatar", () => {
  it("временное состояние не затирает базовое", () => {
    useAvatar.getState().setState("speaking");
    useAvatar.getState().setState("smile");
    const { state, emotion } = useAvatar.getState();
    expect(state).toBe("speaking");
    expect(emotion).toBe("smile");
    expect(visibleState(state, emotion)).toBe("smile");
  });

  it("после окончания цикла возвращается базовое", () => {
    useAvatar.getState().setState("thinking");
    useAvatar.getState().setState("surprise");
    useAvatar.getState().finishEmotion();
    const { state, emotion } = useAvatar.getState();
    expect(visibleState(state, emotion)).toBe("thinking");
  });

  it("новое базовое состояние сбрасывает эмоцию", () => {
    useAvatar.getState().setState("smile");
    useAvatar.getState().setState("speaking");
    expect(useAvatar.getState().emotion).toBeNull();
  });

  it("смена персонажа сбрасывает всё в idle", () => {
    useAvatar.getState().setState("speaking");
    useAvatar.getState().setCharacter("dante");
    expect(useAvatar.getState()).toMatchObject({
      characterId: "dante",
      state: "idle",
      emotion: null,
    });
  });

  it("персонаж из профиля подставляется один раз и не отменяет выбор в чате", () => {
    useAvatar.getState().seedCharacter("dante");
    expect(useAvatar.getState()).toMatchObject({ characterId: "dante", seeded: true });
    useAvatar.getState().setCharacter("luna");
    useAvatar.getState().seedCharacter("dante");
    expect(useAvatar.getState().characterId).toBe("luna");
  });

  it("без сохранённого персонажа остаётся Луна", () => {
    useAvatar.getState().seedCharacter(null);
    expect(useAvatar.getState()).toMatchObject({ characterId: "luna", seeded: true });
  });

  it("после удаления аккаунта персонаж берётся из нового профиля", () => {
    useAvatar.getState().seedCharacter("luna");
    useAvatar.getState().unseedCharacter();
    useAvatar.getState().seedCharacter("dante");
    expect(useAvatar.getState().characterId).toBe("dante");
  });

  it("setEmotion игнорирует нетемпорарные состояния", () => {
    useAvatar.getState().setEmotion("speaking");
    expect(useAvatar.getState().emotion).toBeNull();
  });
});
