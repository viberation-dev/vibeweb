/** The write-up after its intro, which the top of the page already shows. */
export function ToolWriteUp({ name, paragraphs }: { name: string; paragraphs: string[] }) {
  if (!paragraphs.length) return null;

  return (
    <section
      aria-labelledby="about-title"
      className="bg-card border-border flex flex-col gap-3 rounded-2xl border p-card-sm md:p-card"
    >
      <h2 id="about-title" className="font-heading text-lg font-semibold">
        About {name}
      </h2>
      {paragraphs.map((paragraph) => (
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
