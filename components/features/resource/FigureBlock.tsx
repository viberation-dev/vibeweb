import { FigureZoom } from "@/components/features/resource/FigureZoom";
import { InlineCode } from "@/components/features/resource/InlineCode";
import { cn } from "@/lib/utils";
import type { BlockOf } from "@/lib/validation/blocks";

/**
 * A picture with a caption under it, or a diagram with its parts named in a
 * strip along the bottom of the frame.
 */
export function FigureBlock({
  block,
  priority = false,
  showZoom = true,
}: {
  block: BlockOf<"figure">;
  /** The picture at the top of the page: load it first. */
  priority?: boolean;
  /** Off when the section heading already carries the zoom button. */
  showZoom?: boolean;
}) {
  const { src, alt, body, label, legend, title } = block;
  return (
    <figure className="flex flex-col gap-1">
      <div className="bg-card overflow-hidden rounded-xl border">
        {/* Already sized WebP from public/; next/image would only re-encode it. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          width={1376}
          height={768}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : undefined}
          className="aspect-video w-full object-cover"
        />
        {legend ? (
          <dl
            className={cn(
              "bg-muted/50 dark:bg-muted grid grid-cols-1 gap-3 border-t px-4 py-3",
              legend.length % 3 === 0 ? "sm:grid-cols-3" : "sm:grid-cols-2",
            )}
          >
            {legend.map((part, i) => (
              <div key={part.title}>
                <dt className={cn("text-xs leading-4 font-medium", part.highlight && "text-primary")}>
                  {i + 1}. {part.title}
                </dt>
                <dd className="article-small text-muted-foreground">{part.body}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>
      {body || label || (title && showZoom) ? (
        <figcaption className="text-muted-foreground flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          {body ? (
            <span className="article-small">
              <InlineCode text={body} />
            </span>
          ) : null}
          {label ? <span className="shrink-0 font-mono text-[11px] leading-4">{label}</span> : null}
          {title && showZoom ? <FigureZoom src={src} alt={alt} title={title} /> : null}
        </figcaption>
      ) : null}
    </figure>
  );
}
