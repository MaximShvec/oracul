import "server-only";

export type AssistantFinished = {
  userId: string;
  conversationId: string;
  characterId: string;
  mode: string;
  userMessage: string;
  assistantMessage: string;
};

/** Шаг 3.5 подключит сюда извлечение памяти и резюме. */
export function afterAssistantMessage(event: AssistantFinished): Promise<void> {
  void event;
  return Promise.resolve();
}
