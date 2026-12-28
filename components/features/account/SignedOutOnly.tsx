"use client";

import { useReaderId } from "@/lib/use-reader";

/** Shows its children once the browser knows the reader is signed out. */
export function SignedOutOnly({ children }: { children: React.ReactNode }) {
  return useReaderId() === null ? children : null;
}
