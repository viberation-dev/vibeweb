import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

// The radii globals.css adds, so a later one still replaces an earlier one.
const twMerge = extendTailwindMerge({
  extend: { theme: { radius: ["panel", "control", "control-sm", "chip"] } },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
