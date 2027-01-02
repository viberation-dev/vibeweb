/*
 * Alias-free and dependency-free so it runs under plain `node --test`, for
 * the same reason lib/theme.ts and lib/nav.ts are — see the note at the top
 * of lib/nav.ts.
 */

/** How many quotes the homepage and /tools show: the lowest-order published ones. */
export const HOMEPAGE_SLOTS = 3;

/** Who someone is speaking as. Stored as written here; null is "not tied to a level". */
export const SPEAKING_AS = [
  "First-time builder",
  "Indie hacker",
  "Engineering lead",
  "Agency founder",
] as const;

/**
 * A formatted quote with its quote marks against its first and last words, so
 * they never sit on lines of their own or in a picture's caption. Takes HTML
 * that cleanHtml() has already been through.
 */
export function quotedHtml(html: string): string {
  // Browsers leave empty paragraphs at the end of what was typed.
  const trimmed = html.replace(/(?:\s*<(p|div)>(?:\s|&nbsp;|<br \/>)*<\/\1>)+\s*$/, "").trim();
  // Text at even places, tags at odd ones. cleanHtml() escapes ">" in attributes.
  const parts = trimmed.split(/(<[^>]*>)/);
  const words: number[] = [];
  let figures = 0;
  parts.forEach((part, i) => {
    if (part === "<figure>") figures++;
    else if (part === "</figure>") figures--;
    else if (i % 2 === 0 && !figures && part.trim()) words.push(i);
  });
  if (!words.length) return trimmed;
  const last = words[words.length - 1];
  parts[words[0]] = parts[words[0]].replace(/\S/, "\u201c$&");
  parts[last] = parts[last].replace(/\s*$/, "\u201d$&");
  return parts.join("");
}

/**
 * Up to three letters for a testimonial avatar; the guess is always two.
 *
 * `override` is the row's `initials` column and always wins. It exists for
 * the names this guess gets wrong, which is most names that are not
 * "First Last": particles ("Ana de Sousa" → ADS, not AS), mononyms, handles.
 * Deliberately not clever about those — it takes the obvious guess and the
 * editor corrects it, rather than encoding one culture's name shape as if it
 * were the rule.
 */
export function initialsFrom(
  authorName: string,
  override?: string | null,
): string {
  const chosen = override?.trim();
  // Spread, not index: an emoji is two code units, and half of one is "\ufffd".
  if (chosen) return [...chosen.toUpperCase()].slice(0, 3).join("");

  const parts = authorName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const letters =
    parts.length > 1
      ? [...parts[0]][0] + [...parts[parts.length - 1]][0]
      : [...parts[0]].slice(0, 2).join("");
  return letters.toUpperCase();
}

/**
 * What to store when staff correct a quote as plain text. The site shows
 * `quote_html` when there is one, so new words must clear it or the old ones
 * stay up. Words left alone keep their formatting.
 */
export function quoteCorrection(
  current: string,
  next: string | undefined,
): { quote?: string; quote_html?: null } {
  return next === undefined || next === current ? {} : { quote: next, quote_html: null };
}
