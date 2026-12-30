import type { Metadata } from "next";

import { DesignWorkspace } from "@/components/features/admin/design/DesignWorkspace";
import { SettingsHistory } from "@/components/features/admin/SettingsHistory";
import { parseDesignTokens } from "@/lib/design-tokens";
import { createClient } from "@/lib/integrations/supabase/server";
import { toPictureChoices } from "@/lib/media-choices";
import { listMedia } from "@/lib/queries/media";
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
  const [settings, history, media] = await Promise.all([
    getSiteSettings(client),
    listDesignHistory(client),
    listMedia(client),
  ]);

  return (
    <DesignWorkspace
      saved={{
        tokens: parseDesignTokens(settings.design_tokens),
        defaults: parseDesignTokens(settings.design_token_defaults),
      }}
      pictures={toPictureChoices(media)}
      action={saveDesignAction}
      history={
        <SettingsHistory
          title="Design history"
          description="Every saved change to the design. Restore returns the site to how that change left it."
          entries={history}
          restoreAction={restoreDesignAction}
        />
      }
    />
  );
}
