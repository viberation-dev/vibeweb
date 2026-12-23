import {
  IconAlertTriangle,
  IconApi,
  IconBrain,
  IconBuilding,
  IconCategory,
  IconCircleCheck,
  IconCode,
  IconCpu,
  IconDatabase,
  IconDevices,
  IconDownload,
  IconGift,
  IconHammer,
  IconKey,
  IconLockOpen,
  IconMinus,
  IconPlug,
  IconPoint,
  IconServer,
  IconSignature,
  IconStar,
  IconTag,
  IconTargetArrow,
  IconUser,
  IconWallet,
  IconWorld,
} from "@tabler/icons-react";

import { PricingBadge } from "@/components/features/tools/PricingBadge";
import { GITHUB_STARS, NOT_STATED } from "@/lib/compare";
import { cn } from "@/lib/utils";

/*
 * The comparison matrix's shared cells, used by the workbench and by the
 * curated "A vs B" page so both tables read the same way.
 */

const ROW_ICONS: Record<string, typeof IconPoint> = {
  Pricing: IconWallet,
  "Free tier": IconGift,
  "Free plan": IconGift,
  "Free trial": IconGift,
  Trial: IconGift,
  "Paid plans from": IconTag,
  "Paid plans": IconTag,
  Price: IconTag,
  Cost: IconTag,
  Costs: IconTag,
  "Your own API key": IconKey,
  Category: IconCategory,
  Builds: IconHammer,
  Makes: IconHammer,
  Models: IconBrain,
  "Code it writes": IconCode,
  "Own your code": IconSignature,
  Backend: IconDatabase,
  Databases: IconDatabase,
  Hosting: IconServer,
  Hosts: IconServer,
  "Custom domains": IconWorld,
  Platform: IconDevices,
  "Runs on": IconDevices,
  Install: IconDownload,
  "Do you need to code?": IconCode,
  "Works in": IconPlug,
  "Works with": IconPlug,
  "Built on": IconApi,
  "Local models": IconCpu,
  "Open source": IconLockOpen,
  [GITHUB_STARS]: IconStar,
  "Made by": IconBuilding,
  "Best for": IconUser,
  "Good for": IconTargetArrow,
  "Use it when": IconTargetArrow,
  "Watch out": IconAlertTriangle,
};

export function CompareRowIcon({
  label,
  className,
}: {
  label: string;
  className?: string;
}) {
  const Icon = ROW_ICONS[label] ?? IconPoint;
  return (
    <Icon aria-hidden className={cn("text-primary/80 size-4 shrink-0", className)} />
  );
}

/** One value: a badge for the price tier, a mark for yes/no, else the text. */
export function CompareValue({ label, value }: { label: string; value: string }) {
  if (value === NOT_STATED) {
    // Most tools here are closed, so a dash: there is no count to state.
    if (label === GITHUB_STARS) {
      return (
        <span className="text-muted-foreground">
          <span aria-hidden>—</span>
          <span className="sr-only">No star count</span>
        </span>
      );
    }
    return <span className="text-muted-foreground">{value}</span>;
  }
  if (label === GITHUB_STARS) {
    return (
      <span className="inline-flex items-center gap-1 font-medium tabular-nums">
        <IconStar aria-hidden className="text-primary size-4 shrink-0" />
        {value}
      </span>
    );
  }
  if (label === "Pricing") return <PricingBadge tier={value} />;
  if (value === "Yes") {
    return (
      <span className="text-success inline-flex items-center gap-1 font-medium">
        <IconCircleCheck aria-hidden className="size-4.5 shrink-0" />
        Yes
      </span>
    );
  }
  if (value === "No") {
    return (
      <span className="text-muted-foreground inline-flex items-center gap-1">
        <IconMinus aria-hidden className="size-4.5 shrink-0" />
        No
      </span>
    );
  }
  return <span className="break-words tabular-nums">{value}</span>;
}
