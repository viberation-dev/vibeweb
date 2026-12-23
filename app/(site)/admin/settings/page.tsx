import type { Metadata } from "next";

import { DesignHistory } from "@/components/features/admin/design/DesignHistory";
import { DesignWorkspace } from "@/components/features/admin/design/DesignWorkspace";
import { parseDesignTokens } from "@/lib/design-tokens";
import { createClient } from "@/lib/integrations/supabase/server";
import { getSiteSettings, listDesignHistory } from "@/lib/queries/settings";
import { requireSuperAdmin } from "@/lib/staff";

import { restoreDesignAction, saveDesignAction } from "./actions";

export const metadata: Metadata = { title: "Design & Style" };

/**
 * Site settings, Design & Style: the design tokens with their history
 * (VIB-246, VIB-247). The other areas are routes beside this one; the list
 * is in SettingsShell.
 */
export default async function DesignSettingsPage() {
  await requireSuperAdmin("/admin/settings");

  const client = await createClient();
  const [settings, history] = await Promise.all([
    getSiteSettings(client),
    listDesignHistory(client),
  ]);

  return (
    <DesignWorkspace
      saved={{
        tokens: parseDesignTokens(settings.design_tokens),
        defaults: parseDesignTokens(settings.design_token_defaults),
      }}
      action={saveDesignAction}
      history={<DesignHistory entries={history} restoreAction={restoreDesignAction} />}
    />
  );
}
