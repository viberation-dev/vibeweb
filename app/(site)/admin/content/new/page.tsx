import type { Metadata } from "next";

import { saveContentAction } from "@/app/(site)/admin/content/actions";
import { ContentForm } from "@/components/features/admin/ContentForm";
import { StarterNote } from "@/components/features/admin/StarterNote";
import { Panel } from "@/components/ui/panel";
import { createClient } from "@/lib/integrations/supabase/server";
import { getStarter } from "@/lib/queries/content-templates";
import { BLANK } from "@/lib/content-templates";
import { requireStaff } from "@/lib/staff";

export const metadata: Metadata = { title: "New article" };

export default async function NewContentPage({
  searchParams,
}: {
  searchParams: Promise<{ template?: string; type?: string }>;
}) {
  await requireStaff("/admin/content/new");

  const { template, type } = await searchParams;
  const announcement = type === "announcement";
  const client = await createClient();
  // A template picked by link belongs to the type it was picked for.
  const blank = template === BLANK ? BLANK : undefined;
  const [learn, announcements] = await Promise.all([
    getStarter(client, "learn", announcement ? blank : template),
    getStarter(client, "announcements", announcement ? template : blank),
  ]);
  const composer = announcement ? "/admin/content/new?type=announcement" : "/admin/content/new";

  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 px-[clamp(1.25rem,4vw,2.5rem)] py-10">
      <h1 className="font-heading text-3xl font-bold tracking-[-0.04em]">
        New article
      </h1>
      {(announcement ? announcements : learn) ? <StarterNote composer={composer} /> : null}
      <Panel>
        <ContentForm
          key={`${type}-${template}`}
          content={null}
          starters={{ learn, announcements }}
          initialType={announcement ? "announcement" : "article"}
          action={saveContentAction.bind(null, null)}
        />
      </Panel>
    </main>
  );
}
