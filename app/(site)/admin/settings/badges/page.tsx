import type { Metadata } from "next";

import { AdSlotsForm } from "@/components/features/admin/AdSlotsForm";
import { BadgesForm } from "@/components/features/admin/BadgesForm";
import { SettingsShell } from "@/components/features/admin/SettingsShell";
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
    <SettingsShell
      area="badges"
      description="Card badges and ad placements. Changes apply as soon as they are saved."
    >
      <div className="grid items-start gap-gutter-xl @4xl:grid-cols-2">
        <BadgesForm settings={settings} action={saveBadgesAction} />
        <AdSlotsForm adSlots={settings.ad_slots} action={saveAdSlotsAction} />
      </div>
    </SettingsShell>
  );
}
