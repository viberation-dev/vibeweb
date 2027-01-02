import { bodyColumns, splitHtmlAfterParagraph, textToHtml } from "./content-html.ts";

/*
 * A collection's written guide. Its opening paragraph doubles as the summary
 * on cards, in search and under the page's title, so the editor has one box.
 *
 * Not in lib/collections.ts, which public client components import: this
 * brings the HTML cleaner with it. Alias-free so it runs under `node --test`.
 */

/** Both text columns for a save, plus every word in it for checking. */
export function collectionColumns(html: string) {
  const { body, body_html } = bodyColumns(html);
  const description = body.split("\n\n")[0].replace(/\s+/g, " ").trim();
  return { description, body_html, text: body };
}

/** What the editor opens with. Older collections only have a description. */
export function collectionEditorHtml(row: { description: string | null; body_html: string | null }) {
  return row.body_html ?? textToHtml(row.description ?? "", false);
}

/**
 * The guide without the opening paragraph the page already shows under its
 * title. One that opens any other way (a heading, a picture) stays whole.
 */
export function collectionGuideHtml(bodyHtml: string | null): string {
  if (!bodyHtml) return "";
  return /^<p[\s>]/.test(bodyHtml) ? splitHtmlAfterParagraph(bodyHtml, 1)[1].trim() : bodyHtml;
}
