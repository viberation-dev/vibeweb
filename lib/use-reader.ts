"use client";

import { useEffect, useState } from "react";

import { createClient } from "@/lib/integrations/supabase/client";

/**
 * The signed-in reader's id on a cached page: `undefined` until the browser
 * has checked, then the id or `null`. The page itself is the same for
 * everyone, so anything about the reader is filled in here, after load.
 */
export function useReaderId(): string | null | undefined {
  const [id, setId] = useState<string | null>();
  useEffect(() => {
    let live = true;
    void createClient()
      .auth.getSession()
      .then(({ data }) => {
        if (live) setId(data.session?.user.id ?? null);
      });
    return () => {
      live = false;
    };
  }, []);
  return id;
}
