"use client";

import type { Overrides } from "@puckeditor/core";
import { BLOCK_ICON } from "@/lib/block-icons";
import { puckConfig } from "@/lib/puck-config";

export const puckOverrides: Partial<Overrides> = {
  // Replace each block card with an icon + clean label. This is the single
  // biggest perceptual shift from "developer tool" to "design tool".
  drawerItem: ({ name }) => {
    const Icon = BLOCK_ICON[name];
    const components = puckConfig.components as Record<
      string,
      { label?: string } | undefined
    >;
    const label = components[name]?.label ?? name;
    return (
      <div className="puck-drawer-card" data-block={name}>
        <div className="puck-drawer-card-icon">
          {Icon ? <Icon size={22} strokeWidth={1.75} aria-hidden /> : null}
        </div>
        <div className="puck-drawer-card-label">{label}</div>
      </div>
    );
  },
};
