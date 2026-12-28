"use client";

import { useState, type KeyboardEvent, type ReactNode } from "react";

import { choiceClass } from "@/components/features/resource/pill";

const VIEWS = [
  { id: "rendered", label: "Readable" },
  { id: "raw", label: "Raw SKILL.md" },
] as const;

type View = (typeof VIEWS)[number]["id"];

/**
 * The SKILL.md viewer's two tabs. Both panels come in rendered by the server
 * and stay in the HTML; this only picks which one shows.
 */
export function SkillManifest({
  rendered,
  raw,
  action,
}: {
  rendered: ReactNode;
  raw: ReactNode;
  /** The copy button, on the bar's right. */
  action: ReactNode;
}) {
  const [view, setView] = useState<View>("rendered");
  const panels: Record<View, ReactNode> = { rendered, raw };

  // Two tabs, so either arrow means the other one.
  function onKeyDown(event: KeyboardEvent) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const next: View = view === "rendered" ? "raw" : "rendered";
    setView(next);
    document.getElementById(`skill-md-tab-${next}`)?.focus();
  }

  return (
    <>
      <div className="bg-secondary border-border flex flex-wrap items-center justify-between gap-2 border-b px-card-sm py-3 md:px-card">
        <div role="tablist" aria-label="SKILL.md view" className="flex items-center gap-1">
          {VIEWS.map(({ id, label }) => (
            <button
              key={id}
              id={`skill-md-tab-${id}`}
              type="button"
              role="tab"
              aria-selected={view === id}
              aria-controls={`skill-md-${id}`}
              tabIndex={view === id ? 0 : -1}
              onClick={() => setView(id)}
              onKeyDown={onKeyDown}
              className={choiceClass(view === id)}
            >
              {label}
            </button>
          ))}
        </div>
        {action}
      </div>
      {VIEWS.map(({ id }) => (
        <div
          key={id}
          id={`skill-md-${id}`}
          role="tabpanel"
          aria-labelledby={`skill-md-tab-${id}`}
          tabIndex={0}
          hidden={view !== id}
          className="focus-visible:ring-ring max-h-[36rem] overflow-y-auto p-card-sm focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset md:p-card"
        >
          {panels[id]}
        </div>
      ))}
    </>
  );
}
