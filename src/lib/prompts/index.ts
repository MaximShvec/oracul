// Pure TypeScript: this folder must not import React or Next.js.
export { characters } from "@/lib/shared/characters";
export { MODES, buildChatContext, localeName, renderTemplate } from "./context";
export type { ChatContextInput, ChatMode, PromptMessage } from "./context";
export { compatibilityNotComputed, natalChatShape, natalMissingData } from "./mode-data";
export { createTagStream, parseEmotionTag } from "./tags";
export { templates } from "./templates.generated";
export type { TemplateId } from "./templates.generated";
