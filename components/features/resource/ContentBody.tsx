import { Prose } from "@/components/features/resource/ArticleBody";
import { cleanHtml } from "@/lib/content-html";
import type { Content } from "@/lib/queries/content";

/** HTML from the staff editor. Cleaned here too: the column can be written without the editor. */
export function HtmlBody({ html }: { html: string }) {
  return <div className="content-html" dangerouslySetInnerHTML={{ __html: cleanHtml(html) }} />;
}

/** The body of a piece that is not built from blocks. */
export function ContentBody({ item }: { item: Pick<Content, "type" | "body" | "body_html"> }) {
  if (item.body_html) return <HtmlBody html={item.body_html} />;
  if (!item.body) return null;
  if (item.type === "cheatsheet") {
    /*
     * Preformatted: a cheatsheet lines its columns up with runs of spaces,
     * which only works unwrapped in a fixed-width font. It keeps its own size
     * too, since scaling it is how columns start to wrap.
     */
    return (
      <div className="bg-card overflow-x-auto rounded-xl border p-4 font-mono text-[13px] leading-6 whitespace-pre-wrap">
        {item.body}
      </div>
    );
  }
  // Plain text, not Markdown: nothing in it becomes HTML.
  return <Prose body={item.body} lead />;
}

export function ArticleCover({ item }: { item: Pick<Content, "cover_image" | "cover_alt"> }) {
  if (!item.cover_image) return null;
  return (
    // Already compressed by the media library; next/image would only re-encode it.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={item.cover_image}
      alt={item.cover_alt}
      fetchPriority="high"
      className="bg-muted aspect-video w-full rounded-xl border object-cover"
    />
  );
}
