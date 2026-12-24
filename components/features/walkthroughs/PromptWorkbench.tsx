"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

/**
 * The prompt card with stage tabs: "1. Initial prompt" and "2. After the AI
 * answers". Both stages are server-rendered and only hidden, so the follow-up
 * text is in the HTML and works without JavaScript showing stage one.
 */
export function PromptWorkbench({ stages }: { stages: { label: string; content: React.ReactNode }[] }) {
  const [active, setActive] = useState(0);
  return (
    <section className="bg-card overflow-hidden rounded-xl border">
      <div className="border-b px-4 pt-3 sm:px-6">
        <div role="tablist" aria-label="Prompt stage" className="bg-muted mb-3 inline-flex rounded-chip border p-0.5">
          {stages.map((stage, i) => (
            <button
              key={stage.label}
              type="button"
              role="tab"
              aria-selected={i === active}
              onClick={() => setActive(i)}
              className={cn(
                "cursor-pointer rounded-chip px-3 py-1 text-xs font-medium transition-colors",
                i === active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {i + 1}. {stage.label}
            </button>
          ))}
        </div>
      </div>
      {stages.map((stage, i) => (
        <div key={stage.label} role="tabpanel" hidden={i !== active}>
          {stage.content}
        </div>
      ))}
    </section>
  );
}
