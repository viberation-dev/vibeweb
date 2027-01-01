import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";

import { saveToolAction } from "@/app/(site)/admin/tools/actions";
import { SkillSubmissionPanel } from "@/components/features/admin/SkillSubmissionPanel";
import { StarterNote } from "@/components/features/admin/StarterNote";
import { ToolForm } from "@/components/features/admin/ToolForm";
import { Panel } from "@/components/ui/panel";
import { slugifyHeading } from "@/lib/article-outline";
import { createClient } from "@/lib/integrations/supabase/server";
import { getStarter } from "@/lib/queries/content-templates";
import { getPendingSkillSubmission } from "@/lib/queries/skill-submissions";
import { listTags } from "@/lib/queries/tags";
import { SKILL_AGENT_IDS } from "@/lib/skill-taxonomy";
import { requireStaff } from "@/lib/staff";

export const metadata: Metadata = { title: "New tool" };

export default async function NewToolPage({
  searchParams,
}: {
  searchParams: Promise<{ template?: string; skill?: string }>;
}) {
  await requireStaff("/admin/tools/new");
  const { template, skill } = await searchParams;
  const client = await createClient();

  // `?skill=` opens the form filled in from a submission on the review list.
  const submission =
    skill && z.uuid().safeParse(skill).success
      ? await getPendingSkillSubmission(client, skill)
      : null;
  if (skill && !submission) notFound();

  const [useCases, starter] = await Promise.all([
    listTags(client, "use_case"),
    getStarter(client, "tools", template),
  ]);

  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 px-[clamp(1.25rem,4vw,2.5rem)] py-10">
      <h1 className="font-heading text-3xl font-bold tracking-[-0.04em]">
        {submission ? "Review a skill" : "New tool"}
      </h1>
      {submission ? <SkillSubmissionPanel submission={submission} /> : null}
      {starter ? <StarterNote composer="/admin/tools/new" /> : null}
      <Panel>
        <ToolForm
          key={template}
          starter={starter}
          tool={null}
          submissionId={submission?.id}
          prefill={
            submission
              ? {
                  name: submission.name,
                  slug: slugifyHeading(submission.name),
                  category: "skills",
                  tagline: submission.description,
                  outbound_url: submission.url,
                  skill_category: submission.category,
                  // Listings record where a skill does not work.
                  skill_agents_excluded: SKILL_AGENT_IDS.filter(
                    (agent) => !submission.agents.includes(agent),
                  ),
                }
              : undefined
          }
          action={saveToolAction.bind(null, null)}
          useCases={useCases}
          selectedUseCases={[]}
        />
      </Panel>
    </main>
  );
}
