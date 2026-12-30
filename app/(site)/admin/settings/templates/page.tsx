import type { Metadata } from "next";

import { TemplatesWorkspace } from "@/components/features/admin/TemplatesWorkspace";
import { createClient } from "@/lib/integrations/supabase/server";
import { getTemplateDefaults, listContentTemplates } from "@/lib/queries/content-templates";
import { requireSuperAdmin } from "@/lib/staff";

import { deleteTemplateAction, saveTemplateAction, saveTemplateDefaultsAction } from "./actions";

export const metadata: Metadata = { title: "Content Templates" };

/** Site settings, Content Templates: the starter texts the staff editors open with. */
export default async function TemplateSettingsPage() {
  await requireSuperAdmin("/admin/settings/templates");

  const client = await createClient();
  const [templates, defaults] = await Promise.all([
    listContentTemplates(client),
    getTemplateDefaults(client),
  ]);

  return (
    <TemplatesWorkspace
      templates={templates}
      defaults={defaults}
      saveAction={saveTemplateAction}
      deleteAction={deleteTemplateAction}
      saveDefaultsAction={saveTemplateDefaultsAction}
    />
  );
}
