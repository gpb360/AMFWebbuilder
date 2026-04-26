/**
 * Icons shown next to each block name in the Puck sidebar (Components drawer).
 * Used by the drawerItem override in puck-overrides.tsx.
 */

import {
  LayoutTemplate,
  Columns3,
  LayoutGrid,
  Heading as HeadingIcon,
  AlignLeft,
  MousePointerClick,
  Image as ImageIcon,
  Minus,
  Rows3,
  Sparkles,
  Megaphone,
  ListOrdered,
  BadgeCheck,
  Quote,
  Car,
  CircleHelp,
  Rocket,
  TrendingUp,
  PanelTop,
  PanelBottom,
  Film,
  PackageOpen,
  type LucideIcon,
} from "lucide-react";

export const BLOCK_ICON: Record<string, LucideIcon> = {
  // Layout
  Section: LayoutTemplate,
  Columns: Columns3,
  Grid: LayoutGrid,
  ElementContainer: PackageOpen,

  // Text
  Heading: HeadingIcon,
  Paragraph: AlignLeft,
  Button: MousePointerClick,

  // Media
  Image: ImageIcon,
  Divider: Minus,
  Space: Rows3,
  Icon: Sparkles,

  // Marketing
  Hero: Megaphone,
  HowItWorks: ListOrdered,
  WhyCardoor: BadgeCheck,
  Testimonials: Quote,
  SoldGrid: Car,
  FAQ: CircleHelp,
  FinalCTA: Rocket,
  StatCard: TrendingUp,

  // Structure
  Header: PanelTop,
  Footer: PanelBottom,

  // Media (extras)
  Video: Film,
};
