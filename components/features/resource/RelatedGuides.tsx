import Link from "next/link";

export type RelatedItem = { title: string; href: string; meta: string };

const card =
  "bg-card hover:border-primary flex h-full flex-col justify-between gap-1 rounded-xl border p-3 transition-colors";

/** Where to go next. The author's own picks when the guide ends on links. */
export function RelatedGuides({ items }: { items: RelatedItem[] }) {
  if (!items.length) return null;
  return (
    <section className="flex flex-col gap-3 border-t pt-4">
      <h2 className="text-muted-foreground text-xs leading-4 font-medium">Related guides</h2>
      <ul className={`grid grid-cols-1 items-stretch gap-gutter-sm ${items.length % 3 ? "sm:grid-cols-2" : "sm:grid-cols-3"}`}>
        {items.map((item) => {
          const body = (
            <>
              <span className="text-sm leading-5 font-semibold">{item.title}</span>
              <span className="text-primary font-mono text-[11px] leading-4">{item.meta}</span>
            </>
          );
          return (
            <li key={item.href}>
              {item.href.startsWith("/") ? (
                <Link href={item.href} className={card}>
                  {body}
                </Link>
              ) : (
                <a href={item.href} target="_blank" rel="noopener noreferrer" className={card}>
                  {body}
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
