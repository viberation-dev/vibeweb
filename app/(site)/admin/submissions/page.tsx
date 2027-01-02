import type { Metadata } from "next";

import { SubmissionListing } from "@/components/features/admin/SubmissionListing";
import { SubmissionShell } from "@/components/features/admin/SubmissionShell";
import { createClient } from "@/lib/integrations/supabase/server";
import { listSubmissions } from "@/lib/queries/submissions";
import { requireStaff } from "@/lib/staff";
import { submissionCategoryLabel } from "@/lib/submission-category";

export const metadata: Metadata = { title: "Submissions" };

/** Every tool and skill visitors sent in, newest first. */
export default async function AdminSubmissionsPage() {
  await requireStaff("/admin/submissions");

  const items = await listSubmissions(await createClient());
  // Only what the list shows: a pasted SKILL.md can be 8,000 characters.
  const rows = items.map((item) => ({
    kind: item.kind,
    id: item.id,
    status: item.status,
    name: item.name,
    url: item.url,
    terms: item.terms,
    description: item.description,
    email: item.email,
    categoryLabel: submissionCategoryLabel(item),
  }));

  return (
    <SubmissionShell current={null} items={items}>
      <SubmissionListing items={rows} />
    </SubmissionShell>
  );
}
