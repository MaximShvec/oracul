import "server-only";
import { enqueue } from "@/lib/memory/queue";
import { rememberAfterReply } from "@/lib/memory/jobs";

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
  enqueue(() => rememberAfterReply(event));
  return Promise.resolve();
}
