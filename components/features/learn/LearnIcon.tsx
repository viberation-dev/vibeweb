import {
  IconBook2,
  IconBrain,
  IconBrandGit,
  IconBrowser,
  IconBulb,
  IconChecklist,
  IconDatabase,
  IconFileDescription,
  IconFileText,
  IconGitPullRequest,
  IconHelp,
  IconLock,
  IconHistory,
  IconPencil,
  IconPlugConnected,
  IconRocket,
  IconSchool,
  IconShieldCheck,
  IconShieldLock,
  IconSpeakerphone,
  IconStack2,
  IconTerminal2,
  IconAdjustments,
  IconWand,
} from "@tabler/icons-react";

import type { ContentType } from "@/lib/learn";
import type { Content } from "@/lib/queries/content";

const BY_TYPE: Record<ContentType, typeof IconBook2> = {
  guide: IconBook2,
  article: IconFileText,
  cheatsheet: IconChecklist,
  course_link: IconSchool,
  help_article: IconHelp,
  role_guide: IconBook2,
  announcement: IconSpeakerphone,
};

/** The piece's subject, so a grid that is mostly guides is not one icon. */
const BY_SLUG: Record<string, typeof IconBook2> = {
  "mcp-server-trust": IconShieldCheck,
  "several-coding-clis": IconStack2,
  "writing-skills": IconWand,
  "skills-explained": IconBrain,
  "coding-clis-explained": IconTerminal2,
  "mcp-servers-explained": IconPlugConnected,
  "global-or-project-config": IconAdjustments,
  "supabase-mcp-guide": IconDatabase,
  "playwright-mcp-guide": IconBrowser,
  "what-an-agent-skill-is": IconFileDescription,
  "writing-your-first-skill": IconPencil,
  "installing-skills-safely": IconShieldLock,
  "choosing-your-first-setup": IconRocket,
  "what-vibe-coding-is": IconBulb,
  "git-commands-worth-memorising": IconBrandGit,
  "course-git-for-beginners": IconBrandGit,
  "rls-is-the-boundary": IconLock,
  "why-ai-forgets-context": IconHistory,
  "reviewing-code-you-did-not-write": IconGitPullRequest,
};

export function LearnIcon({
  item,
  className,
}: {
  item: Pick<Content, "slug" | "type">;
  className?: string;
}) {
  const Icon = BY_SLUG[item.slug] ?? BY_TYPE[item.type];
  return <Icon aria-hidden className={className} />;
}
