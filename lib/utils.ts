import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

// The radii and spacing globals.css adds, so a later one still replaces an earlier one.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      radius: ["panel", "control", "control-sm", "chip"],
      spacing: [
        "card",
        "card-sm",
        "card-md",
        "card-lg",
        "gutter",
        "gutter-sm",
        "gutter-lg",
        "gutter-xl",
      ],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
