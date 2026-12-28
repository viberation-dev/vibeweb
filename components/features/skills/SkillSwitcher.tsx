"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { pillClass } from "@/components/features/resource/pill";

/**
 * Jump straight from one skill's page to another.
 *
 * A pick made with a pointer goes at once. On Windows an arrow key changes a
 * closed select without opening it, so a keyboard pick waits for Go.
 */
export function SkillSwitcher({
  current,
  skills,
}: {
  current: string;
  skills: ReadonlyArray<{ slug: string; name: string }>;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [chosen, setChosen] = useState(current);
  const byPointer = useRef(false);

  const go = (slug: string) => startTransition(() => router.push(`/tools/${slug}`));

  return (
    <div className="flex w-full items-center gap-2 text-xs font-medium sm:w-auto">
      <label htmlFor="switch-skill" className="text-muted-foreground shrink-0">
        Switch skill
      </label>
      <select
        id="switch-skill"
        value={chosen}
        aria-busy={pending || undefined}
        onPointerDown={() => {
          byPointer.current = true;
        }}
        onKeyDown={() => {
          byPointer.current = false;
        }}
        onChange={(event) => {
          setChosen(event.target.value);
          if (byPointer.current) go(event.target.value);
        }}
        className="border-border bg-card hover:border-primary focus-visible:border-primary focus-visible:ring-ring h-9 min-w-0 flex-1 cursor-pointer rounded-chip border px-3 text-base transition-colors focus-visible:ring-3 focus-visible:outline-none sm:h-8 sm:max-w-56 sm:text-xs"
      >
        {skills.map((skill) => (
          <option key={skill.slug} value={skill.slug}>
            {skill.name}
          </option>
        ))}
      </select>
      {chosen !== current ? (
        <button type="button" onClick={() => go(chosen)} className={pillClass}>
          Go
        </button>
      ) : null}
    </div>
  );
}
