import { cleanHtml } from "@/lib/content-html";
import { quotedHtml } from "@/lib/testimonials";
import { cn } from "@/lib/utils";

/** A testimonial's words in quote marks, with their formatting when they have any. */
export function QuoteText({
  quote,
  html,
  className,
}: {
  quote: string;
  html: string | null;
  className?: string;
}) {
  if (!html) return <span className="whitespace-pre-line">&ldquo;{quote}&rdquo;</span>;
  return (
    <div
      // The card sets the size; content-html would use the article's.
      className={cn("content-html [font-size:inherit] [line-height:inherit]", className)}
      // Cleaned here as well as on save: staff can write the column through the API.
      dangerouslySetInnerHTML={{ __html: quotedHtml(cleanHtml(html)) }}
    />
  );
}
