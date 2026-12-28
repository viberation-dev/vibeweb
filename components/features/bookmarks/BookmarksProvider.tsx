"use client";

import { createContext, useContext, useEffect, useState } from "react";

import { createClient } from "@/lib/integrations/supabase/client";
import { listBookmarks } from "@/lib/queries/bookmarks";
import type { Enums } from "@/types/supabase";

type Saved = {
  /** `modelId` asks about one model of a family (VIB-113), not the family. */
  has: (id: string, modelId?: string | null) => boolean;
  toggle: (id: string, modelId?: string | null) => void;
  /** How many items of this type the reader has saved. */
  count: number;
};

const SavedContext = createContext<Saved | null>(null);

/**
 * Which items on a cached listing the reader has saved, loaded in the
 * browser so the page itself can be the same for everyone.
 *
 * Leave `targetType` out on a page that mixes tools and content, and pass
 * `includeModels` on a model family's page. Signed out,
 * nothing is saved and nothing is fetched. A Save press updates
 * this straight away; the server action does the real write.
 */
export function BookmarksProvider({
  targetType,
  includeModels = false,
  children,
}: {
  targetType?: Enums<"target_kind">;
  includeModels?: boolean;
  children: React.ReactNode;
}) {
  const [ids, setIds] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => {
    let live = true;
    const supabase = createClient();
    void supabase.auth.getSession().then(async ({ data }) => {
      const user = data.session?.user;
      if (!user) return;
      const rows = await listBookmarks(supabase, user.id, targetType, {
        includeModels,
      }).catch(() => []);
      if (live) setIds(new Set(rows.map((row) => key(row.target_id, row.model_id))));
    });
    return () => {
      live = false;
    };
  }, [targetType, includeModels]);

  const value: Saved = {
    has: (id, modelId) => ids.has(key(id, modelId)),
    count: ids.size,
    toggle: (id, modelId) =>
      setIds((current) => {
        const next = new Set(current);
        if (!next.delete(key(id, modelId))) next.add(key(id, modelId));
        return next;
      }),
  };

  return <SavedContext value={value}>{children}</SavedContext>;
}

const key = (id: string, modelId?: string | null) =>
  modelId ? `${id}:${modelId}` : id;

export function useSaved(): Saved | null {
  return useContext(SavedContext);
}
