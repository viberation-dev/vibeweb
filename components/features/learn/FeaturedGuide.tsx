import { IconArrowRight, IconSchool } from "@tabler/icons-react";
import Link from "next/link";

import { LearnIcon } from "@/components/features/learn/LearnIcon";
import { buttonVariants } from "@/components/ui/button";
import { contentHref, contentPillarLabel } from "@/lib/learn";
import { FEATURED_GUIDE } from "@/lib/learn-cards";
import type { Content } from "@/lib/queries/content";
import { readingTimeLabel } from "@/lib/reading-time";
import { roleLevelLabel } from "@/lib/role-level";

/** The one guide shown large at the top of /learn. */
export function FeaturedGuide({ item }: { item: Content }) {
  const href = contentHref(item.type, item.slug);

  return (
    <section
      aria-labelledby="featured-guide"
      className="bg-card border-border grid items-center overflow-hidden rounded-2xl border md:gap-6 md:p-card lg:grid-cols-12"
    >
      <div className="border-border bg-secondary overflow-hidden max-md:border-b md:rounded-xl md:border lg:col-span-5">
        {/* Already sized WebP from public/; next/image would only re-encode it. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={FEATURED_GUIDE.image}
          alt=""
          width={1376}
          height={768}
          fetchPriority="high"
          className="h-44 w-full object-cover md:h-64"
        />
      </div>

      <div className="flex flex-col gap-2 p-card-sm md:gap-3 md:p-0 lg:col-span-7">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="bg-primary/10 text-primary-ink inline-flex items-center gap-1 rounded-chip px-2 py-0.5 text-xs font-medium md:px-3 md:py-1">
            <LearnIcon item={item} className="size-3.5" />
            Featured guide
          </span>
          <span className="text-muted-foreground md:bg-secondary rounded-chip font-mono text-[0.6875rem] leading-4 md:px-3 md:py-1">
            {item.pillar ? (
              <span className="max-md:hidden">
                {contentPillarLabel(item.pillar)} ·{" "}
              </span>
            ) : null}
            {roleLevelLabel(item.role_level)} ·{" "}
            {readingTimeLabel(item.body, item.blocks)}
          </span>
        </div>

        <h2
          id="featured-guide"
          className="font-heading text-lg leading-snug font-bold tracking-tight text-balance md:text-[2rem] md:leading-tight"
        >
          <Link href={href} className="hover:text-primary transition-colors">
            {item.title}
          </Link>
        </h2>
        <p className="text-muted-foreground max-w-prose text-sm leading-relaxed text-pretty">
          {FEATURED_GUIDE.blurb}
        </p>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Link
            href={href}
            className={buttonVariants({
              className: "rounded-chip px-4 max-md:h-8 max-md:text-xs md:px-6",
            })}
          >
            Read the guide
            <IconArrowRight aria-hidden />
          </Link>
          <Link
            href="/walkthroughs"
            className={buttonVariants({
              variant: "secondary",
              className:
                "border-border hover:border-primary rounded-chip px-3 max-md:h-8 max-md:text-xs md:px-4",
            })}
          >
            <IconSchool aria-hidden />
            Try a walkthrough
          </Link>
        </div>
      </div>
    </section>
  );
}
