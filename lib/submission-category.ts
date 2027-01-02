import { skillCategoryLabel, toSkillCategory } from "@/lib/skill-taxonomy";
import type { Submission } from "@/lib/submissions";
import { toolCategoryLabel, toToolCategory } from "@/lib/tool-categories";

/** The category's name, from whichever list its kind uses. */
export function submissionCategoryLabel({ kind, category }: Pick<Submission, "kind" | "category">): string {
  const skill = kind === "skill" ? toSkillCategory(category) : undefined;
  if (skill) return skillCategoryLabel(skill);
  const tool = toToolCategory(category ?? undefined);
  return tool ? toolCategoryLabel(tool) : "No category given";
}
