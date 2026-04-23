import { createElement } from "react";
import { type Appearance, appearanceStyle } from "@/lib/appearance";

export type HeadingProps = {
  text: string;
  level: 1 | 2 | 3 | 4;
  size: number;
  weight: "" | "400" | "500" | "600" | "700" | "800";
  align: "left" | "center" | "right";
  sectionId?: string;
  appearance?: Appearance;
};

export function Heading({
  text,
  level,
  size,
  weight,
  align,
  sectionId,
  appearance,
}: HeadingProps) {
  const tag = `h${Number(level) || 2}`;

  // Direct style override wins over the per-level CSS default. When size is 0,
  // fall back to the level's default clamp (defined in globals.css).
  const headingStyle: React.CSSProperties = {};
  if (typeof size === "number" && size > 0) headingStyle.fontSize = `${size}px`;
  if (weight) headingStyle.fontWeight = weight;

  return (
    <div
      id={sectionId || undefined}
      className={`prim prim-heading prim-heading-${tag}`}
      style={appearanceStyle(appearance)}
    >
      <div className="prim-inner container" style={{ textAlign: align }}>
        {createElement(tag, { style: headingStyle }, text)}
      </div>
    </div>
  );
}
