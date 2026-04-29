"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { Overrides } from "@puckeditor/core";
import { BLOCK_ICON } from "@/lib/block-icons";
import { puckConfig } from "@/lib/puck-config";

export const visualEditorOverrides: Partial<Overrides> = {
  fields: ({ children }) => {
    return <InspectorFieldGroups>{children}</InspectorFieldGroups>;
  },
  fieldLabel: ({
    children,
    icon,
    label,
    el = "label",
    readOnly,
    className,
  }) => {
    const El = el;
    const { group, text } = splitFieldLabel(label);
    const inspectorGroup = getInspectorGroup(group, text);

    return (
      <El
        className={`${className ?? ""} cardoor-field-label`.trim()}
        data-inspector-group={inspectorGroup}
        data-field-group={group ?? undefined}
      >
        <div className="cardoor-field-label-heading">
          {group ? (
            <span className="cardoor-field-label-group">{group}</span>
          ) : null}
          <span className="cardoor-field-label-text">
            {icon ? (
              <span className="cardoor-field-label-icon" aria-hidden="true">
                {icon}
              </span>
            ) : null}
            {text}
          </span>
          {readOnly ? (
            <span className="cardoor-field-label-readonly">Read-only</span>
          ) : null}
        </div>
        {children}
      </El>
    );
  },
  drawerItem: ({ name }) => {
    return <BlockDrawerTile name={name} />;
  },
};

function InspectorFieldGroups({ children }: { children: ReactNode }) {
  useEffect(() => {
    function applyFieldGroups() {
      const fieldCards = Array.from(
        document.querySelectorAll<HTMLElement>(
          ".cardoor-visual-editor [class*='_Sidebar--right_'] [class*='_PuckFields-field_']"
        )
      );
      let previousGroup = "";

      fieldCards.forEach((card) => {
        const label = card.querySelector<HTMLElement>(".cardoor-field-label");
        const hasNativeLabel = Boolean(label);
        const sliderLabel =
          card.querySelector<HTMLElement>(".cardoor-slider-field-label")
            ?.textContent || "";
        const colorLabel =
          card.querySelector<HTMLElement>(".cardoor-color-field-label")
            ?.textContent || "";
        const group =
          label?.dataset.inspectorGroup ||
          (colorLabel
            ? "Color"
            : sliderLabel
            ? getInspectorGroup(undefined, sliderLabel)
            : "");

        if (!group) {
          delete card.dataset.cardoorInspectorGroup;
          delete card.dataset.cardoorInspectorGroupLabel;
          delete card.dataset.cardoorInspectorGroupStart;
          previousGroup = "";
          return;
        }

        card.dataset.cardoorInspectorGroup = group;
        card.dataset.cardoorInspectorGroupLabel = group;

        if (hasNativeLabel && group !== previousGroup) {
          card.dataset.cardoorInspectorGroupStart = "true";
        } else {
          delete card.dataset.cardoorInspectorGroupStart;
        }

        if (hasNativeLabel) previousGroup = group;
      });
    }

    applyFieldGroups();
    const observer = new MutationObserver(applyFieldGroups);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return () => observer.disconnect();
  }, [children]);

  useEffect(() => {
    delete document.documentElement.dataset.cardoorInspectorScope;
    delete document.documentElement.dataset.cardoorInspectorScopeLabel;
    delete document.documentElement.dataset.cardoorInspectorComponent;
    delete document.documentElement.dataset.cardoorInspectorMode;
  }, []);

  return <>{children}</>;
}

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

function splitFieldLabel(label: string) {
  const [group, ...rest] = label.split(" · ");

  if (!group || rest.length === 0) {
    return { text: label };
  }

  return { group, text: rest.join(" · ") };
}

function getInspectorGroup(group: string | undefined, text: string) {
  const normalizedGroup = group?.toLowerCase() ?? "";
  const normalizedText = text.toLowerCase();

  if (isScopedElementGroup(normalizedGroup)) {
    return group || "Settings";
  }

  if (
    normalizedText.includes("font") ||
    normalizedText.includes("semantic level") ||
    normalizedText.includes("size") ||
    normalizedText.includes("weight") ||
    normalizedGroup.includes("heading style")
  ) {
    return "Typography";
  }

  if (
    normalizedGroup.includes("background") ||
    normalizedText.includes("background and spacing") ||
    normalizedText.includes("image opacity") ||
    normalizedText.includes("background image")
  ) {
    return "Background";
  }

  if (
    normalizedText.includes("color") ||
    normalizedText.includes("overlay") ||
    normalizedText.includes("accent")
  ) {
    return "Color";
  }

  if (
    normalizedGroup.includes("layout") ||
    normalizedGroup.includes("spacing") ||
    normalizedText.includes("align") ||
    normalizedText.includes("gap") ||
    normalizedText.includes("padding") ||
    normalizedText.includes("width") ||
    normalizedText.includes("height") ||
    normalizedText.includes("radius")
  ) {
    return "Layout";
  }

  if (
    normalizedGroup.includes("button") ||
    normalizedGroup.includes("actions") ||
    normalizedText.includes("link") ||
    normalizedText.includes("href")
  ) {
    return "Actions";
  }

  if (
    normalizedGroup.includes("advanced") ||
    normalizedGroup.includes("source")
  ) {
    return "Advanced";
  }

  if (
    normalizedGroup.includes("content") ||
    normalizedGroup.includes("text") ||
    normalizedGroup.includes("imported element")
  ) {
    return "Content";
  }

  if (normalizedGroup.includes("appearance")) {
    return "Appearance";
  }

  return group || "Settings";
}

function isScopedElementGroup(group: string) {
  return [
    "logo",
    "navigation",
    "cta button",
    "primary button",
    "secondary button",
  ].some((scope) => group.includes(scope));
}
