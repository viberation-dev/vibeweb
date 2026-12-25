import Link from "next/link";

import type { Testimonial } from "@/lib/queries/testimonials";
import { ROLE_LEVELS } from "@/lib/role-level";
import { initialsFrom } from "@/lib/testimonials";

/**
 * "Trusted by AI builders": the first three published quotes under the
 * directory (2026-12 redesign). Same rows and order as the homepage's proof
 * section; staff pick which three lead with sort_order.
 *
 * "Manage quotes" is staff-only. The directory is public and cached, so the link
 * renders for everyone and CSS shows it once SiteChrome marks <html> with
 * data-staff. The admin route is gated on its own either way.
 */
export function BuilderQuotes({ quotes }: { quotes: Testimonial[] }) {
  if (!quotes.length) return null;

  return (
    <section
      aria-labelledby="builder-quotes"
      className="border-border flex flex-col gap-6 border-t pt-10"
    >
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div className="flex flex-col gap-1">
          <h2
            id="builder-quotes"
            className="font-heading text-2xl font-semibold tracking-tight"
          >
            Trusted by AI builders
          </h2>
          <p className="text-muted-foreground text-sm">
            Real quotes from builders choosing tools without the hype.
          </p>
        </div>
        <Link
          href="/admin/testimonials"
          className="text-primary hidden text-sm font-medium hover:underline [[data-staff]_&]:inline"
        >
          Manage quotes
        </Link>
      </div>

      <ul className="grid items-stretch gap-gutter-xl md:grid-cols-3">
        {quotes.map((t) => {
          const level = ROLE_LEVELS.find((l) => l.value === t.role_level);
          const meta = [t.location, level && `${level.label} builder`]
            .filter(Boolean)
            .join(" · ");
          return (
            <li
              key={t.id}
              className="bg-card border-border flex flex-col justify-between gap-gutter-xl rounded-2xl border p-card"
            >
              <blockquote className="text-[0.95rem] leading-relaxed text-pretty">
                &ldquo;{t.quote}&rdquo;
              </blockquote>
              <div className="flex items-center gap-3">
                <span
                  aria-hidden
                  className="bg-primary/10 text-primary-ink flex size-9 shrink-0 items-center justify-center rounded-full font-mono text-xs"
                >
                  {initialsFrom(t.author_name, t.initials)}
                </span>
                <div className="flex min-w-0 flex-col">
                  <span className="text-sm font-semibold">{t.author_name}</span>
                  {meta ? (
                    <span className="text-muted-foreground font-mono text-xs">
                      {meta}
                    </span>
                  ) : null}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
