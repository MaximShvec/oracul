import type { ReactNode } from "react";
import { parseMarkdown, type Block, type Inline } from "@/lib/legal/markdown";

function renderInline(inline: Inline[]): ReactNode[] {
  return inline.map((part, index) => {
    switch (part.type) {
      case "strong":
        return (
          <strong key={index} className="font-semibold text-gold">
            {part.text}
          </strong>
        );
      case "link":
        return (
          <a
            key={index}
            href={part.href}
            className="text-gold underline underline-offset-2"
          >
            {part.text}
          </a>
        );
      case "todo":
        return (
          <mark key={index} className="rounded bg-bordeaux/60 px-1 text-parchment">
            {part.text}
          </mark>
        );
      default:
        return part.text;
    }
  });
}

function renderBlock(block: Block, index: number): ReactNode {
  switch (block.type) {
    case "heading": {
      const className =
        block.level === 1
          ? "font-display text-3xl text-gold"
          : block.level === 2
            ? "mt-8 font-display text-xl text-gold"
            : "mt-5 font-display text-lg text-gold";
      const Tag = block.level === 1 ? "h1" : block.level === 2 ? "h2" : "h3";
      return (
        <Tag key={index} className={className}>
          {renderInline(block.inline)}
        </Tag>
      );
    }
    case "list": {
      const Tag = block.ordered ? "ol" : "ul";
      return (
        <Tag
          key={index}
          className={`mt-3 space-y-1 pl-6 ${block.ordered ? "list-decimal" : "list-disc"}`}
        >
          {block.items.map((item, itemIndex) => (
            <li key={itemIndex}>{renderInline(item)}</li>
          ))}
        </Tag>
      );
    }
    default:
      return (
        <p key={index} className="mt-3">
          {renderInline(block.inline)}
        </p>
      );
  }
}

export function MarkdownView({ source }: { source: string }) {
  return (
    <article className="text-base leading-relaxed text-parchment/85">
      {parseMarkdown(source).map(renderBlock)}
    </article>
  );
}
