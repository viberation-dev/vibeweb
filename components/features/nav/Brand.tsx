"use client";

import { createContext, use, type ReactNode } from "react";

// Types only: this ships to every visitor, and the design registry need not.
import type { Brand } from "@/lib/design-tokens";

const BrandContext = createContext<Brand | null>(null);

/**
 * The brand name, tagline and mark set in Design & Style. The root layout
 * provides the saved one; the settings preview provides the draft.
 */
export function BrandProvider({ brand, children }: { brand: Brand; children: ReactNode }) {
  return <BrandContext value={brand}>{children}</BrandContext>;
}

export function useBrand(): Brand {
  const brand = use(BrandContext);
  if (!brand) throw new Error("useBrand needs a BrandProvider above it.");
  return brand;
}

export function BrandName() {
  return useBrand().name;
}

/** Always a whole sentence, since the footer carries on after it. */
export function BrandTagline() {
  const { tagline } = useBrand();
  return /[.!?…]$/.test(tagline) ? tagline : `${tagline}.`;
}
