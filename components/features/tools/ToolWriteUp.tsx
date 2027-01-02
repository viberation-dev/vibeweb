import { HtmlBody } from "@/components/features/resource/ContentBody";

/** The write-up after its intro, which the top of the page already shows. */
export function ToolWriteUp({
  name,
  paragraphs,
  html,
}: {
  name: string;
  paragraphs: string[];
  /** The formatted version, shown instead of the paragraphs. */
  html?: string;
}) {
  if (html === undefined ? !paragraphs.length : !html) return null;

  return (
    <section
      aria-labelledby="about-title"
      className="bg-card border-border flex flex-col gap-3 rounded-2xl border p-card-sm md:p-card"
    >
      <h2 id="about-title" className="font-heading text-lg font-semibold">
        About {name}
      </h2>
      {html ? <HtmlBody html={html} /> : paragraphs.map((paragraph) => (
        <p
          key={paragraph}
          className="text-muted-foreground max-w-prose text-sm leading-relaxed text-pretty whitespace-pre-line md:text-base"
        >
          {paragraph}
        </p>
      ))}
    </section>
  );
}
