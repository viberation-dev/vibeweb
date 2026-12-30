import {
  IconBolt,
  IconBorderRadius,
  IconComponents,
  IconPalette,
  IconSpacingHorizontal,
  IconTypography,
  type Icon,
} from "@tabler/icons-react";
import type { ComponentType } from "react";

import type { DesignState } from "@/lib/design-tokens";
import type { PictureChoice } from "@/lib/media-choices";

import { ColourPanel } from "./ColourPanel";
import { ComponentsPanel } from "./ComponentsPanel";
import { IdentityPanel } from "./IdentityPanel";
import { RadiusPanel } from "./RadiusPanel";
import { SpacingPanel } from "./SpacingPanel";
import { TypographyPanel } from "./TypographyPanel";

/** What every category panel gets: the unsaved design, and a way to change it. */
export type DesignPanelProps = {
  draft: DesignState;
  onChange: (next: DesignState) => void;
  /** The media library's pictures, newest first. */
  pictures: PictureChoice[];
};

export type DesignCategory = {
  id: string;
  label: string;
  icon: Icon;
  /** Left out until the category really changes the site: the tab says "Soon". */
  Panel?: ComponentType<DesignPanelProps>;
};

/**
 * The tabs of the Design & Style area, in order.
 *
 * To bring a category to life: store and paint its values in
 * lib/design-tokens.ts, write its panel against DesignPanelProps, and set
 * `Panel` here. Saving, history, Reset all, the unsaved-changes status and
 * the preview work on the whole DesignState, so they need no wiring.
 */
export const DESIGN_CATEGORIES: readonly DesignCategory[] = [
  { id: "colours", label: "Colors", icon: IconPalette, Panel: ColourPanel },
  { id: "typography", label: "Typography", icon: IconTypography, Panel: TypographyPanel },
  { id: "spacing", label: "Spacing", icon: IconSpacingHorizontal, Panel: SpacingPanel },
  { id: "radius", label: "Border radius", icon: IconBorderRadius, Panel: RadiusPanel },
  { id: "components", label: "Components", icon: IconComponents, Panel: ComponentsPanel },
  { id: "identity", label: "Identity", icon: IconBolt, Panel: IdentityPanel },
];
