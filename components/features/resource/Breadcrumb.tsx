import Link from "next/link";

/**
 * Where you are, and the way back up (VIB-200).
 *
 * Replaces the single "← All of Learn" link the article pages opened with.
 * That link answered "how do I go back" but not "where am I" — on a guide
 * reached from search, which is most of them, the reader arrives with no
 * sense of the section they landed in.
 *
 * The last crumb is the page itself: marked `aria-current` and not a link,
 * because a link to the page you are on is a control that does nothing. On a
 * phone it is dropped: the title is the next thing down.
 */
export type Crumb = { label: string; href?: string };

export function Breadcrumb({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="text-muted-foreground flex min-w-0 items-center gap-x-1 text-xs leading-4 font-medium">
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <li key={`${item.label}-${index}`} className={`flex items-center gap-x-1 ${last ? "min-w-0 max-sm:hidden" : "shrink-0"}`}>
              {item.href && !last ? (
                <Link href={item.href} className="hover:text-foreground transition-colors">
                  {item.label}
                </Link>
              ) : (
                <span
                  aria-current={last ? "page" : undefined}
                  className={last ? "text-foreground truncate" : undefined}
                >
                  {item.label}
                </span>
              )}
              {last ? null : (
                <span aria-hidden className={index === items.length - 2 ? "max-sm:hidden" : undefined}>
                  /
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
