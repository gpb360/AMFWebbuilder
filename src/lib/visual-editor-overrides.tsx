"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Overrides } from "@puckeditor/core";
import { BLOCK_ICON } from "@/lib/block-icons";
import { puckConfig } from "@/lib/puck-config";

export const visualEditorOverrides: Partial<Overrides> = {
  drawerItem: ({ name }) => {
    return <BlockDrawerTile name={name} />;
  },
};

type TooltipPosition = {
  left: number;
  top: number;
};

function BlockDrawerTile({ name }: { name: string }) {
  const tileRef = useRef<HTMLDivElement>(null);
  const [tooltip, setTooltip] = useState<TooltipPosition | null>(null);
  const Icon = BLOCK_ICON[name];
  const label = getBlockLabel(name);

  const updateTooltip = useCallback(() => {
    const tile = tileRef.current;
    if (!tile) return;

    const rect = tile.getBoundingClientRect();
    setTooltip({
      left: rect.right + 10,
      top: rect.top + rect.height / 2,
    });
  }, []);

  const hideTooltip = useCallback(() => setTooltip(null), []);

  useEffect(() => {
    if (!tooltip) return;

    window.addEventListener("resize", updateTooltip);
    window.addEventListener("scroll", updateTooltip, true);

    return () => {
      window.removeEventListener("resize", updateTooltip);
      window.removeEventListener("scroll", updateTooltip, true);
    };
  }, [tooltip, updateTooltip]);

  return (
    <div
      ref={tileRef}
      className="puck-drawer-card"
      data-block={name}
      aria-label={label}
      title={label}
      tabIndex={0}
      onBlur={hideTooltip}
      onFocus={updateTooltip}
      onMouseEnter={updateTooltip}
      onMouseLeave={hideTooltip}
      onPointerDown={hideTooltip}
    >
      <div className="puck-drawer-card-icon" aria-hidden="true">
        {Icon ? <Icon size={22} strokeWidth={1.75} /> : null}
      </div>
      <span className="puck-drawer-card-label cardoor-sr-only">{label}</span>
      {tooltip && typeof document !== "undefined"
        ? createPortal(
            <div
              className="cardoor-drawer-tooltip"
              role="tooltip"
              style={{ left: tooltip.left, top: tooltip.top }}
            >
              {label}
            </div>,
            document.body
          )
        : null}
    </div>
  );
}

function getBlockLabel(name: string) {
  const components = puckConfig.components as Record<
    string,
    { label?: string } | undefined
  >;

  return components[name]?.label ?? name;
}
