import type { Metadata } from "next";

import { saveToolAction } from "@/app/(site)/admin/tools/actions";
import { StarterNote } from "@/components/features/admin/StarterNote";
import { ToolForm } from "@/components/features/admin/ToolForm";
import { Panel } from "@/components/ui/panel";
import { createClient } from "@/lib/integrations/supabase/server";
import { getStarter } from "@/lib/queries/content-templates";
import { listTags } from "@/lib/queries/tags";
import { requireStaff } from "@/lib/staff";

export const metadata: Metadata = { title: "New tool" };

export default async function NewToolPage({
  searchParams,
}: {
  searchParams: Promise<{ template?: string }>;
}) {
  await requireStaff("/admin/tools/new");
  const { template } = await searchParams;
  const client = await createClient();
  const [useCases, starter] = await Promise.all([
    listTags(client, "use_case"),
    getStarter(client, "tools", template),
  ]);

  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 px-[clamp(1.25rem,4vw,2.5rem)] py-10">
      <h1 className="font-heading text-3xl font-bold tracking-[-0.04em]">
        New tool
      </h1>
      {starter ? <StarterNote composer="/admin/tools/new" /> : null}
      <Panel>
        <ToolForm
          key={template}
          starter={starter}
          tool={null}
          action={saveToolAction.bind(null, null)}
          useCases={useCases}
          selectedUseCases={[]}
        />
      </Panel>
    </main>
  );
}
