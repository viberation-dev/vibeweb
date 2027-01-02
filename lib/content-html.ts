import sanitizeHtml from "sanitize-html";

/*
 * The HTML an article body may contain. Every path to a page goes through
 * cleanHtml(): on save, and again on render, because staff can also write
 * the column straight through the API.
 *
 * Alias-free so it runs under plain `node --test`.
 */

/** Sites an <iframe> may load. Anything else is dropped. */
export const EMBED_HOSTS = [
  "www.youtube.com",
  "www.youtube-nocookie.com",
  "player.vimeo.com",
  "www.loom.com",
  "codepen.io",
  "codesandbox.io",
  "stackblitz.com",
];

const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    "p", "h1", "h2", "h3", "h4", "div", "br", "hr",
    "strong", "em", "u", "s", "sub", "sup", "mark", "small", "abbr", "time", "code", "kbd", "a",
    "ul", "ol", "li", "dl", "dt", "dd", "blockquote", "pre", "aside", "details", "summary",
    "figure", "figcaption", "img", "video", "source", "iframe",
    "table", "thead", "tbody", "tr", "th", "td",
  ],
  allowedAttributes: {
    a: ["href", "title", "rel"],
    abbr: ["title"],
    time: ["datetime"],
    aside: ["class"],
    details: ["open"],
    img: ["src", "alt", "width", "height", "loading"],
    video: ["src", "poster", "controls", "preload"],
    source: ["src", "type"],
    iframe: ["src", "title", "loading", "allowfullscreen"],
    th: ["colspan", "rowspan", "scope"],
    td: ["colspan", "rowspan"],
  },
  allowedClasses: { aside: ["callout"] },
  allowedSchemes: ["https", "http", "mailto"],
  allowedSchemesByTag: { img: ["https"], video: ["https"], source: ["https"], iframe: ["https"] },
  allowProtocolRelative: false,
  allowedIframeHostnames: EMBED_HOSTS,
  allowIframeRelativeUrls: false,
  transformTags: {
    // What browsers write when they format a contenteditable themselves.
    b: "strong",
    i: "em",
    strike: "s",
    del: "s",
    a: sanitizeHtml.simpleTransform("a", { rel: "noopener" }),
    img: sanitizeHtml.simpleTransform("img", { loading: "lazy" }),
    iframe: sanitizeHtml.simpleTransform("iframe", { loading: "lazy" }),
  },
  // Media whose address was refused would leave an empty box.
  exclusiveFilter: ({ tag, attribs }) =>
    (tag === "iframe" || tag === "img" || tag === "source") && !attribs.src,
};

export function cleanHtml(html: string): string {
  return sanitizeHtml(html, OPTIONS).trim();
}

/** The same words as plain text: a blank line between paragraphs, one line per list item. */
export function htmlToText(html: string): string {
  const spaced = cleanHtml(html)
    .replace(/<(?:br|hr)\s*\/?>/g, "\n")
    // Before a block too: browsers leave the first typed line outside any tag.
    .replace(/<(?:p|h[1-4]|div|dl|blockquote|pre|aside|details|figure|table)\b/g, "\n\n$&")
    .replace(/<(?:ul|ol)\b/g, "\n$&")
    .replace(/<\/(?:p|h[1-4]|div|ul|ol|dl|blockquote|pre|summary|figcaption|table)>/g, "$&\n\n")
    .replace(/<\/(?:li|dt|dd|tr)>/g, "$&\n")
    .replace(/<\/(?:th|td)>/g, "$& ");
  return sanitizeHtml(spaced, { allowedTags: [], allowedAttributes: {} })
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/\u00a0/g, " ")
    // Last, so "&amp;lt;" ends as the "&lt;" that was typed.
    .replace(/&amp;/g, "&")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Both body columns for a save. A body with no words and no media is no body.
 *
 * Headings above the first paragraph go last in the plain text: cards, search
 * snippets and /blog all quote how `body` opens, and "Overview" says nothing.
 */
export function bodyColumns(html: string): { body: string; body_html: string | null } {
  const clean = cleanHtml(html);
  const lead = clean.match(/^(?:<h[1-4]>[\s\S]*?<\/h[1-4]>\s*)+/)?.[0] ?? "";
  const body = [clean.slice(lead.length), lead].map(htmlToText).filter(Boolean).join("\n\n");
  return { body, body_html: body || /<(?:img|video|iframe)\b/.test(clean) ? clean : null };
}

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Opens a plain-text body in the editor looking the way its page shows it. */
export function textToHtml(text: string, preformatted: boolean): string {
  const escaped = escapeHtml(text.trim());
  if (!escaped) return "";
  if (preformatted) return `<pre><code>${escaped}</code></pre>`;
  return escaped
    .split(/\n{2,}/)
    .map((p) => `<p>${p.replace(/`([^`\n]+)`/g, "<code>$1</code>").replace(/\n/g, "<br />")}</p>`)
    .join("\n");
}

/** False for plain paragraphs, which a plain-text description shows just as well. */
export function needsHtml(html: string): boolean {
  return /<(?!\/?(?:p|br)\b)/.test(cleanHtml(html));
}

/**
 * A tool's formatted description as its page shows it: the first paragraph is
 * the intro at the top, the rest gets its own section. See splitWriteUp for
 * the plain-text version.
 */
export function splitHtmlIntro(html: string): { intro: string | null; html: string } {
  const clean = cleanHtml(html);
  // Headings above the first paragraph stay with the rest.
  const match = clean.match(/^((?:<h[1-4]>[\s\S]*?<\/h[1-4]>\s*)*)<p>([\s\S]*?)<\/p>/);
  // A picture in the opening paragraph would be lost in the intro's plain text.
  if (!match || /<(?:img|video|iframe)\b/.test(match[2])) return { intro: null, html: clean };
  return { intro: htmlToText(match[2]) || null, html: (match[1] + clean.slice(match[0].length)).trim() };
}

const VOID_TAGS = new Set(["br", "hr", "img", "source"]);

/**
 * Cuts cleaned HTML after its nth top-level paragraph, for the in-article ad.
 * Only between top-level elements, so neither half has an unclosed tag.
 */
export function splitHtmlAfterParagraph(html: string, n: number): [string, string] {
  let depth = 0;
  let seen = 0;
  for (const match of html.matchAll(/<(\/?)([a-z0-9]+)[^>]*>/g)) {
    const [tag, closing, name] = match;
    if (VOID_TAGS.has(name)) continue;
    depth += closing ? -1 : 1;
    if (closing && name === "p" && depth === 0 && ++seen === n) {
      const cut = match.index + tag.length;
      return html.slice(cut).trim() ? [html.slice(0, cut), html.slice(cut)] : [html, ""];
    }
  }
  return [html, ""];
}

/** The address to embed for a pasted link, or null when its site is not allowed. */
export function embedUrl(input: string): string | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(?:www|m)\./, "");
  const video =
    host === "youtu.be"
      ? url.pathname.slice(1)
      : host === "youtube.com" && url.pathname === "/watch"
        ? url.searchParams.get("v")
        : null;
  if (video) return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(video)}`;
  return url.protocol === "https:" && EMBED_HOSTS.includes(url.hostname) ? url.href : null;
}
