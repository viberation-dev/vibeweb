"use client";

import { greetingFor } from "@/lib/home-feed";
import { useBrowserValue } from "@/lib/use-browser-value";

/**
 * "Good evening, Ali." on the viewer's clock, not the server's (VIB-170).
 *
 * The server renders its own hour so the heading is never blank or shifted
 * on first paint; useBrowserValue corrects it right after hydration, which
 * is what keeps this out of a hydration mismatch.
 */
export function Greeting({ serverHour, name }: { serverHour: number; name?: string }) {
  const hour = useBrowserValue(() => new Date().getHours(), serverHour);

  return (
    <>
      {greetingFor(hour)}
      {name ? `, ${name}` : ""}. What are you building?
    </>
  );
}
