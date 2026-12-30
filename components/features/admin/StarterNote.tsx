import Link from "next/link";

import { BLANK, composerHref } from "@/lib/content-templates";

/** Says where the text in a new item came from, and how to open it empty. */
export function StarterNote({ composer }: { composer: string }) {
  return (
    <p className="text-muted-foreground text-sm">
      This opens with a starter template. Replace every [[blank]], or{" "}
      <Link
        href={composerHref(composer, BLANK)}
        className="text-primary font-medium hover:underline"
      >
        start with an empty page
      </Link>
      .
    </p>
  );
}
