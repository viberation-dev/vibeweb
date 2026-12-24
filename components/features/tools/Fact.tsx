import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** Past this, a value reads as a sentence: regular weight, and under its label on phones. */
const LONG_VALUE = 32;

/** One label/value row in a `<dl>` of facts — the tool page's key-info, rail and model specs. */
export function Fact({ label, value }: { label: string; value: ReactNode }) {
  const long = typeof value === "string" && value.length > LONG_VALUE;
  return (
    <div
      className={cn(
        "border-border flex justify-between gap-x-4 gap-y-0.5 border-b py-1.5 last:border-b-0 sm:py-2",
        long ? "flex-col sm:flex-row sm:items-center" : "items-center",
      )}
    >
      <dt className="text-muted-foreground shrink-0 text-xs font-medium">
        {label}
      </dt>
      <dd
        className={cn(
          "min-w-0",
          long
            ? "text-[0.8125rem] sm:text-right sm:text-sm"
            : "text-right text-xs font-medium",
        )}
      >
        {value}
      </dd>
    </div>
  );
}
