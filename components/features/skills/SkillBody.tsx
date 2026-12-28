import { InlineCode } from "@/components/features/resource/InlineCode";
import { parseSkillBody, type SkillBlock } from "@/lib/skill-md";

/**
 * A SKILL.md body, readable. Third-party text: every string below is a text
 * node, so nothing in the file can become markup or a link here.
 */
export function SkillBody({ text }: { text: string }) {
  return (
    <div className="flex flex-col gap-3 text-sm leading-relaxed [overflow-wrap:anywhere]">
      {parseSkillBody(text).map((block, i) => (
        <Block key={i} block={block} />
      ))}
    </div>
  );
}

function Block({ block }: { block: SkillBlock }) {
  switch (block.kind) {
    case "heading": {
      // The page's own h1 and h2 sit above these.
      const Heading = block.level <= 1 ? "h3" : block.level === 2 ? "h4" : "h5";
      return (
        <Heading
          className={
            block.level <= 1
              ? "font-heading text-lg font-semibold tracking-tight"
              : "font-heading mt-2 text-base font-semibold"
          }
        >
          <InlineCode text={block.text} />
        </Heading>
      );
    }
    case "paragraph":
      return (
        <p className="text-muted-foreground">
          <InlineCode text={block.text} />
        </p>
      );
    case "list": {
      const List = block.ordered ? "ol" : "ul";
      return (
        <List
          start={block.ordered ? block.start : undefined}
          className={`text-muted-foreground flex flex-col gap-1.5 pl-5 ${block.ordered ? "list-decimal" : "list-disc"}`}
        >
          {block.items.map((item, i) => (
            <li key={i}>
              <InlineCode text={item} />
            </li>
          ))}
        </List>
      );
    }
    case "code":
      return (
        <pre className="bg-secondary border-border overflow-x-auto rounded-xl border p-3 font-mono text-xs whitespace-pre-wrap">
          {block.code}
        </pre>
      );
  }
}
