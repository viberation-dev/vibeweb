import type { Metadata } from "next";

import { saveComparisonAction } from "@/app/(site)/admin/comparisons/actions";
import { ComparisonForm } from "@/components/features/admin/ComparisonForm";
import { StarterNote } from "@/components/features/admin/StarterNote";
import { Panel } from "@/components/ui/panel";
import { createClient } from "@/lib/integrations/supabase/server";
import { getStarter } from "@/lib/queries/content-templates";
import { listAllTools } from "@/lib/queries/tools";
import { requireStaff } from "@/lib/staff";

export const metadata: Metadata = { title: "New comparison" };

export default async function NewComparisonPage({
  searchParams,
}: {
  searchParams: Promise<{ template?: string }>;
}) {
  await requireStaff("/admin/comparisons/new");

  const supabase = await createClient();
  const { template } = await searchParams;
  const [tools, starter] = await Promise.all([
    listAllTools(supabase),
    getStarter(supabase, "comparisons", template),
  ]);

  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 px-[clamp(1.25rem,4vw,2.5rem)] py-10">
      <h1 className="font-heading text-3xl font-bold tracking-[-0.04em]">
        New comparison
      </h1>
      {starter ? <StarterNote composer="/admin/comparisons/new" /> : null}
      <Panel>
        <ComparisonForm
          key={template}
          starter={starter}
          comparison={null}
          tools={tools.map(({ id, name, category }) => ({ id, name, category }))}
          action={saveComparisonAction.bind(null, null)}
        />
      </Panel>
    </main>
  );
}
