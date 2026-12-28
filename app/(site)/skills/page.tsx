import type { Metadata } from "next";

import { SkillsDirectory, type SkillsParams } from "@/components/features/skills/SkillsDirectory";

export const metadata: Metadata = {
  title: "Skills",
  description:
    "Agent skills worth installing. Read each SKILL.md, see the tools it asks for and its independent security checks, then copy the install command for your agent.",
};

/*
 * /skills with a search (`q`) renders here, per request. Every other /skills
 * URL is rewritten by next.config to ./directory/…, which is cached.
 */
export default async function SkillsPage({ searchParams }: { searchParams: Promise<SkillsParams> }) {
  return <SkillsDirectory params={await searchParams} />;
}
