"use client";

import { useEffect } from "react";

import { createClient } from "@/lib/integrations/supabase/client";
import { recordVisit } from "@/lib/queries/history";
import { incrementContentViews, incrementToolViews } from "@/lib/queries/views";

/**
 * Counts a view and, for a signed-in reader, adds the page to their history.
 *
 * From the browser because the page is served from the cache: a server-side
 * after() would only run when the page is regenerated, not on each view. A
 * crawler that runs no JavaScript is no longer counted, which suits a
 * popularity signal.
 */
export function RecordView({
  targetType,
  targetId,
  slug,
}: {
  targetType: "tool" | "content";
  targetId: string;
  slug: string;
}) {
  useEffect(() => {
    const supabase = createClient();
    void (targetType === "tool"
      ? incrementToolViews(supabase, slug)
      : incrementContentViews(supabase, slug)
    ).catch(() => {});
    void supabase.auth.getSession().then(({ data }) => {
      const userId = data.session?.user.id;
      if (userId) void recordVisit(supabase, userId, { targetType, targetId });
    });
  }, [targetType, targetId, slug]);
  return null;
}
