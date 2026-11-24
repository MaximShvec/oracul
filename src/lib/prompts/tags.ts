import type { AvatarState } from "@/lib/shared/characters";

const emotions = new Set<AvatarState>(["idle", "smile", "surprise", "concern"]);

const completeTag = /\[\[(emotion|flag):([a-z_]+)\]\]/g;

export type ParsedTags = {
  text: string;
  emotion: AvatarState | null;
  flags: string[];
};

export function parseEmotionTag(input: string, trim = true): ParsedTags {
  let emotion: AvatarState | null = null;
  const flags: string[] = [];
  const stripped = input.replace(completeTag, (_match, kind: string, value: string) => {
    if (kind === "emotion" && emotions.has(value as AvatarState))
      emotion = value as AvatarState;
    if (kind === "flag") flags.push(value);
    return "";
  });
  return { text: trim ? stripped.replace(/\s+$/u, "") : stripped, emotion, flags };
}

export type TagStream = {
  push: (chunk: string) => ParsedTags;
  flush: () => ParsedTags;
};

/** Не отдаёт клиенту незакрытый хвост вроде «[[emo». */
export function createTagStream(): TagStream {
  let pending = "";

  const take = (final: boolean): ParsedTags => {
    const source = pending;
    const open = source.lastIndexOf("[[");
    const closed = open === -1 || source.indexOf("]]", open) !== -1;
    if (!final && open !== -1 && !closed) {
      pending = source.slice(open);
      return parseEmotionTag(source.slice(0, open), false);
    }
    pending = "";
    return parseEmotionTag(source, final);
  };

  return {
    push(chunk) {
      pending += chunk;
      return take(false);
    },
    flush() {
      return take(true);
    },
  };
}
