import { IconArrowLeft } from "@tabler/icons-react";
import type { Metadata } from "next";
import Link from "next/link";

import { SubmitSkill } from "@/components/features/skills/SubmitSkill";

export const metadata: Metadata = {
  title: "Submit a skill",
  description:
    "Send us an open-source agent skill to list. We check the permissions each SKILL.md asks for before it goes in the directory.",
  alternates: { canonical: "/skills/submit" },
};

/** Static: the form is a client component with a server action. */
export default function SubmitSkillPage() {
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-4 p-4 md:gap-8 md:p-6 md:py-8">
      <section className="flex max-w-2xl flex-col gap-1 md:gap-2">
        <Link
          href="/skills"
          className="text-muted-foreground hover:text-primary inline-flex w-fit items-center gap-1 text-xs font-medium"
        >
          <IconArrowLeft aria-hidden className="size-4" />
          Back to Skills directory
        </Link>
        <h1 className="font-heading text-[1.875rem] leading-tight font-bold tracking-tight text-balance md:text-[2.5rem]">
          Submit a skill
        </h1>
        <p className="text-muted-foreground text-sm text-pretty md:text-base">
          Share a portable <code className="font-mono text-[0.85em]">SKILL.md</code>{" "}
          instruction pack for Claude Code, Codex, Gemini CLI, Cursor or another
          agent. Every skill is checked for the permissions it declares before
          it is listed.
        </p>
      </section>

      <SubmitSkill />
    </main>
  );
}
