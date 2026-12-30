import type { Metadata } from "next";

import { BadgesWorkspace } from "@/components/features/admin/BadgesWorkspace";
import { createClient } from "@/lib/integrations/supabase/server";
import { getSiteSettings } from "@/lib/queries/settings";
import { requireSuperAdmin } from "@/lib/staff";

import { saveAdSlotsAction, saveBadgesAction } from "../actions";

export const metadata: Metadata = { title: "Badges & Ad Slots" };

/**
 * Site settings, Badges & Ad Slots (VIB-187).
 *
 * The badge rules are an editorial decision that changes with the traffic,
 * and a decision that changes should not need a deploy.
 */
export default async function BadgeSettingsPage() {
  await requireSuperAdmin("/admin/settings/badges");
  const settings = await getSiteSettings(await createClient());

  return (
    <BadgesWorkspace
      settings={settings}
      saveBadges={saveBadgesAction}
      saveAdSlots={saveAdSlotsAction}
    />
  );
}
