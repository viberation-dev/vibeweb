/**
 * Splits a tool's description at its blank lines: the first paragraph is the
 * intro at the top of the page and in the quick view, the rest gets its own
 * section. A description with no blank line is all intro, as before.
 *
 * Alias-free, so it runs under plain `node --test`.
 */
export function splitWriteUp(description: string | null): { intro: string | null; rest: string[] } {
  // \s also covers the \r a browser textarea sends.
  const [intro, ...rest] = (description ?? "")
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  return { intro: intro ?? null, rest };
}
