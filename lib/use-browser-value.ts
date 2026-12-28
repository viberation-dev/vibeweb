import { useSyncExternalStore } from "react";

const neverChanges = () => () => {};

/**
 * A value only the browser knows: localStorage, a cookie, the clock.
 *
 * Renders `server` on the server and while hydrating, so the markup matches,
 * then the real value straight after. `read` runs on every render, so it must
 * return a primitive and must not throw.
 *
 * It does not watch for changes. Where the visitor can change the value, keep
 * their choice in state and let it win: `picked ?? stored`.
 */
export function useBrowserValue<T extends string | number | boolean | null>(
  read: () => T,
  server: T,
): T {
  return useSyncExternalStore(neverChanges, read, () => server);
}
