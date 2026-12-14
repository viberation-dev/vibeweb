import { AD_SLOTS, isAdSlotOn, type AdSlotId } from "@/lib/ad-slots";
import { getSiteSettingsCached } from "@/lib/queries/settings";

import { AdUnit } from "./AdUnit";

/**
 * A hand-placed ad unit, by slot id (lib/ad-slots.ts). Renders nothing off
 * the live site, like the AdSense script itself, or when a super admin has
 * switched the slot off in /admin/settings.
 */
export async function AdSlot({
  id,
  className,
}: {
  id: AdSlotId;
  className?: string;
}) {
  if (process.env.DEPLOY_ENV !== "production") return null;
  const settings = await getSiteSettingsCached();
  if (!isAdSlotOn(settings.ad_slots, id)) return null;

  const unit = AD_SLOTS.find((s) => s.id === id)!.unit;
  return <AdUnit unit={unit} className={className} />;
}
