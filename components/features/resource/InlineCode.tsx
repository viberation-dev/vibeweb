/**
 * Authored text with `backticked` spans set as code.
 *
 * The one piece of markup authored text gets. Everything else stays literal,
 * so nothing an author types becomes HTML.
 */
export function InlineCode({ text, plain = false }: { text: string; plain?: boolean }) {
  // An odd index is always the captured span between two backticks.
  return text.split(/`([^`\n]+)`/).map((part, i) =>
    i % 2 ? (
      <code
        key={i}
        className={plain ? "font-mono" : "bg-muted rounded-sm px-1.5 py-0.5 font-mono text-[0.86em] break-words"}
      >
        {part}
      </code>
    ) : (
      part
    ),
  );
}
