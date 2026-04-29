import type { CSSProperties } from "react";

export type Appearance = {
  bg?: string;
  bgImage?: string;
  bgImageOpacity?: number;
  bgOverlay?: string;
  bgOverlayOpacity?: number;
  fg?: string;
  accent?: string;
  paddingY?: number;
  headingFont?: string;
  headingSize?: number;
  radius?: number;
};

export const DEFAULT_APPEARANCE: Appearance = {
  bg: "",
  bgImage: "",
  fg: "",
  accent: "",
  paddingY: 96,
  headingFont: "",
  headingSize: 0,
  radius: 0,
};

export function appearanceStyle(a?: Appearance): CSSProperties {
  if (!a) return {};
  const s: CSSProperties & Record<string, string | number> = {};
  if (a.bg) s.backgroundColor = a.bg;
  if (a.bgImage) {
    s.backgroundImage = `url(${a.bgImage})`;
    s.backgroundSize = "cover";
    s.backgroundPosition = "center";
    s.backgroundRepeat = "no-repeat";
  }
  if (a.fg) s.color = a.fg;
  if (typeof a.paddingY === "number") {
    s.paddingTop = `${a.paddingY}px`;
    s.paddingBottom = `${a.paddingY}px`;
  }
  if (a.accent) s["--block-accent"] = a.accent;
  if (a.headingFont) {
    s["--block-heading-font"] = `"${a.headingFont}", var(--font-display)`;
  }
  if (typeof a.headingSize === "number" && a.headingSize > 0) {
    s["--block-heading-size"] = `${a.headingSize}px`;
  }
  if (typeof a.radius === "number" && a.radius > 0) {
    s.borderRadius = `${a.radius}px`;
    s.overflow = "hidden";
  }
  return s;
}
