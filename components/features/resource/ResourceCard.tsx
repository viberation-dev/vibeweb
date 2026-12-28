import Link from "next/link";
import type { ReactNode } from "react";

import { DifficultyBadge } from "@/components/features/resource/DifficultyBadge";
import { Badge } from "@/components/ui/badge";
import type { RoleLevel } from "@/lib/role-level";
import { cn } from "@/lib/utils";

export type ResourceCardProps = {
  /** Where the whole card links to. */
  href: string;
  title: string;
  /** Optional square glyph beside the title — the directory's category icon. */
  icon?: ReactNode;
  /** Small label above the title — a category, content type, or collection name. */
  eyebrow?: string;
  /**
   * Render the eyebrow beside the title instead of above it (VIB-208).
   *
   * For search results, where the grid is mixed and two results can share a
   * name — "Grok" the chat app and "Grok" the model family are different
   * rows. Above the title the label reads as a section heading and the eye
   * skips it; beside the name it reads as part of the answer to "which
   * Grok?". Everywhere else the grid is already one kind of thing, so the
   * eyebrow stays where the mockups put it.
   */
  inlineEyebrow?: boolean;
  description?: string | null;
  /** Short pills under the description: tags, pricing tier. */
  badges?: string[];
  /**
   * "New" or "Popular" (VIB-187). Deliberately one string, not a list, and
   * rendered as the design system's Badge rather than a TagPill: it is a
   * claim the site is making about the item, not a fact about the item the
   * way a tag or a price is, so it should not read as one more tag.
   */
  flag?: string;
  /**
   * Skill tier, rendered as the design system's DifficultyBadge rather than
   * a plain pill — its hues are fixed per level so "Beginner" reads the same
   * colour in every theme (readme "Colour").
   */
  difficulty?: RoleLevel;
  /** Quiet text under the title — a count, a date, a star count. */
  meta?: string;
  /**
   * A fact under the title, before the flag and meta: the directory's
   * pricing badge. A node rather than a string so the caller decides its
   * colour; this card does not know what a pricing tier is.
   */
  subtitle?: ReactNode;
  /** The top-right control: an icon-only bookmark toggle. */
  corner?: ReactNode;
  /** A full-width row above the title: the Learn card's type and length. */
  top?: ReactNode;
  /**
   * Plain footer text, in place of badges and actions. Nothing in it is
   * clickable, so it stays under the card's link.
   */
  note?: ReactNode;
  /** Controls on the footer's right — Visit, Details, a folder picker. */
  action?: ReactNode;
  /**
   * Extra classes on the card itself. The motion utilities live here rather
   * than on the component: hover-lift is scoped to the homepage and the
   * Learn hub, and the directory grid stays calm (handoff §4 motion note).
   */
  className?: string;
};

/**
 * One card for every kind of directory item.
 *
 * Deliberately generic: tools, Learn articles, collection entries, bookmarks
 * and history all render through this, so the grid stays visually identical
 * across the site and there is one place to change how a listed item looks
 * (§34).
 *
 * Outlined white card since the 2026-12 listing redesign, which reverses
 * VIB-126's soft surface: icon tile, title and its facts in the header, the
 * bookmark in the top-right corner, tags and actions in a ruled footer.
 */
export function ResourceCard({
  href,
  title,
  icon,
  eyebrow,
  inlineEyebrow,
  description,
  badges,
  flag,
  difficulty,
  meta,
  subtitle,
  corner,
  top,
  note,
  action,
  className,
}: ResourceCardProps) {
  const facts = subtitle || flag || difficulty || meta;

  return (
    <article
      className={cn(
        // The 2026-12 listing redesign: a white card on the paper background,
        // outlined, and the outline darkens on hover rather than the fill
        // changing. The motion utilities still come in through className.
        "bg-card border-border hover:border-muted-foreground/40 focus-within:ring-ring relative flex h-full flex-col gap-gutter rounded-2xl border p-card transition-colors focus-within:ring-2",
        className,
      )}
    >
      <div className="flex flex-col gap-3">
        {top}
        {eyebrow && !inlineEyebrow ? (
          <span className="text-muted-foreground text-xs font-bold tracking-widest uppercase">
            {eyebrow}
          </span>
        ) : null}

        <header className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            {icon ? (
              <span className="bg-secondary border-border text-primary flex size-10 shrink-0 items-center justify-center rounded-xl border has-[img]:bg-white [&_svg]:size-5">
                {icon}
              </span>
            ) : null}
            <div className="flex min-w-0 flex-col gap-1">
              <h3 className="font-heading flex items-baseline gap-2 text-base leading-snug font-semibold tracking-tight">
                {/*
                  The link covers the card via ::after so the whole card is
                  clickable, while the accessible name and keyboard focus stay
                  on real link text. Two lines at most, so a long name does not
                  push the description down a row while its neighbours stay put.
                */}
                <Link
                  href={href}
                  className="hover:text-primary line-clamp-2 text-balance outline-none after:absolute after:inset-0"
                >
                  {title}
                </Link>
                {eyebrow && inlineEyebrow ? (
                  /*
                    shrink-0 so the label survives a long title rather than
                    being squeezed to nothing — it is the part that
                    disambiguates "Grok" the app from "Grok" the models.
                  */
                  <span className="text-muted-foreground shrink-0 text-xs font-bold tracking-widest uppercase">
                    {eyebrow}
                  </span>
                ) : null}
              </h3>
              {facts ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  {subtitle}
                  {flag ? <Badge variant="highlight">{flag}</Badge> : null}
                  {difficulty ? <DifficultyBadge level={difficulty} /> : null}
                  {meta ? (
                    <span className="text-muted-foreground text-xs tabular-nums">
                      {meta}
                    </span>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
          {/* z-10 lifts it above the link's covering ::after. */}
          {corner ? (
            <div className="relative z-10 -mt-1 -mr-1">{corner}</div>
          ) : null}
        </header>

        {description ? (
          <p className="text-muted-foreground line-clamp-2 min-h-[2lh] text-sm leading-relaxed text-pretty">
            {description}
          </p>
        ) : null}
      </div>

      {note ? (
        <footer className="border-border mt-auto flex items-center justify-between gap-2 border-t pt-3">
          {note}
        </footer>
      ) : badges?.length || action ? (
        /*
          z-10 lifts the footer above the link's covering ::after — without it
          the card-wide click target would swallow every control in here.
          mt-auto keeps it on the bottom edge however tall the card grows.
        */
        <footer
          className={cn(
            "border-border relative z-10 mt-auto items-center justify-between gap-2 border-t pt-3",
            // Tags alone: hiding them (Design & Style) hides the ruled bar too.
            // A form gets its own full-width row: beside the tags it did not fit.
            action ? "flex has-[form]:flex-wrap has-[form]:gap-y-3" : "[display:var(--card-tags)]",
          )}
        >
          {badges?.length ? (
            <div className="min-w-0 flex-wrap items-center gap-1 [display:var(--card-tags)]">
              {badges.map((badge) => (
                <span
                  key={badge}
                  className="bg-secondary text-muted-foreground rounded-md px-2 py-0.5 text-xs font-medium first-letter:uppercase"
                >
                  {badge}
                </span>
              ))}
            </div>
          ) : null}
          {action ? (
            <div className="ml-auto flex shrink-0 items-center gap-2 has-[form]:w-full">
              {action}
            </div>
          ) : null}
        </footer>
      ) : null}
    </article>
  );
}
