import type { Metadata } from "next";
import Link from "next/link";

import { ResourceCard } from "@/components/features/resource/ResourceCard";
import { Badge } from "@/components/ui/badge";
import { createAnonClient } from "@/lib/integrations/supabase/anon";
import { listContent } from "@/lib/queries/content";
import { contentView } from "@/lib/resource-view";

export const metadata: Metadata = {
  title: "Docs",
  description:
    "How Viberation itself works. Help with your account, your bookmarks, the directory and the walkthrough, in plain English.",
};

/**
 * The documentation hub (VIB-104), linked from the visitor footer.
 *
 * §28 defines this precisely, and it is not a new system: user-facing docs
 * are the `content` table's `help_article` and `role_guide` rows, surfaced in
 * their own IA section, "distinct from Learn (which teaches vibe-coding, not
 * the platform)". CLAUDE.md and lib/learn.ts say "no separate docs system" —
 * still true. There is no second store, no Nextra, no second editor. This is
 * a view.
 *
 * Phasing, also from §28: end-user help at MVP, author and admin guides at
 * Phase 1.5, seller docs at v2.0. The later audiences are signposted rather
 * than hidden, the same way the app shell signposts its Phase 1.5 hubs —
 * absent reads as a broken taxonomy, "coming with contributors" reads as a
 * plan.
 */
const AUDIENCE_SECTIONS = [
  {
    key: "enduser",
    title: "For visitors and members",
    blurb:
      "Using the site: your account, bookmarks, the directory, the walkthrough, and what signing up actually changes.",
    live: true,
  },
  {
    key: "author",
    title: "For contributors",
    blurb:
      "Writing and publishing on Viberation. Arrives when contributor accounts do.",
    live: false,
  },
  {
    key: "seller",
    title: "For partners",
    blurb:
      "Listing and selling through Viberation. Arrives with the marketplace.",
    live: false,
  },
] as const;

// Public, published content only: cached and rebuilt every hour.
export const revalidate = 3600;

export default async function DocsPage() {
  const supabase = createAnonClient();

  /*
   * Only `help_article` here. `role_guide` rows exist in the schema for the
   * later audiences, and there are none yet — querying for them would return
   * an empty list and say nothing that the signpost below does not say
   * better.
   */
  const { items } = await listContent(supabase, {
    types: ["help_article"],
    sort: "title",
    pageSize: 100,
  });

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-14">
      <header>
        <p className="text-primary flex items-center gap-2.5 text-xs font-bold tracking-widest uppercase">
          <span aria-hidden className="bg-primary h-0.5 w-5 rounded-full" />
          Documentation
        </p>
        <h1 className="font-heading mt-3.5 text-3xl font-bold tracking-[-0.04em] lg:text-4xl">
          Docs
        </h1>
        <p className="text-muted-foreground mt-3.5 max-w-[60ch] text-lg leading-relaxed">
          How this site works, in plain English. If you want to know how to{" "}
          <em>build</em> things rather than how to use this site, that is the{" "}
          <Link
            href="/learn"
            className="text-primary font-semibold hover:underline"
          >
            Learn hub
          </Link>
          .
        </p>
      </header>

      <div className="mt-12 space-y-14">
        {AUDIENCE_SECTIONS.map((section) => (
          <section key={section.key}>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="font-heading text-xl font-bold tracking-tight">
                {section.title}
              </h2>
              {section.live ? (
                <Badge variant="secondary">{items.length}</Badge>
              ) : (
                <Badge variant="outline">Coming later</Badge>
              )}
            </div>
            <p className="text-muted-foreground mt-2 max-w-[60ch]">
              {section.blurb}
            </p>

            {section.live ? (
              items.length ? (
                <ul className="mt-6 grid gap-gutter md:grid-cols-2 lg:grid-cols-3">
                  {items.map((item) => (
                    <li key={item.id}>
                      <ResourceCard {...contentView(item)} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted-foreground mt-6 text-sm">
                  Nothing written yet.
                </p>
              )
            ) : null}
          </section>
        ))}
      </div>

      <section className="bg-secondary mt-16 rounded-2xl p-card-lg">
        <h2 className="font-heading text-lg font-bold tracking-tight">
          Still stuck?
        </h2>
        <p className="text-muted-foreground mt-2 max-w-[60ch]">
          <Link
            href="/contact"
            className="text-primary font-semibold hover:underline"
          >
            Send us a message
          </Link>{" "}
          or email{" "}
          <a
            href="mailto:hello@viberation.dev"
            className="text-primary font-semibold hover:underline"
          >
            hello@viberation.dev
          </a>{" "}
          and the answer usually ends up on this page afterwards, so the next
          person does not have to ask.
        </p>
      </section>
    </main>
  );
}
