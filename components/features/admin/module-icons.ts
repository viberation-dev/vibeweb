import {
  IconAdjustments,
  IconArrowsLeftRight,
  IconBook2,
  IconFolders,
  IconInbox,
  IconMessageCircle,
  IconPhoto,
  IconQuote,
  IconStack2,
  type Icon,
} from "@tabler/icons-react";

import type { AdminModuleId } from "@/lib/admin-modules";

/** One icon per admin module, for the dashboard and the sidebar. */
export const MODULE_ICONS: Record<AdminModuleId, Icon> = {
  content: IconBook2,
  tools: IconStack2,
  submissions: IconInbox,
  testimonials: IconQuote,
  comments: IconMessageCircle,
  comparisons: IconArrowsLeftRight,
  settings: IconAdjustments,
  media: IconPhoto,
  collections: IconFolders,
};
