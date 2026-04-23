import { type Appearance, appearanceStyle } from "@/lib/appearance";
import { resolveIcon } from "@/lib/icon-library";

export type IconBlockProps = {
  icon: string;
  size: number;
  color: string;
  strokeWidth: number;
  align: "left" | "center" | "right";
  appearance?: Appearance;
};

export function IconBlock({
  icon,
  size,
  color,
  strokeWidth,
  align,
  appearance,
}: IconBlockProps) {
  const Icon = resolveIcon(icon);

  return (
    <div className="prim prim-icon" style={appearanceStyle(appearance)}>
      <div className="prim-inner container" style={{ textAlign: align }}>
        {Icon ? (
          <Icon
            size={size || 32}
            strokeWidth={strokeWidth || 1.75}
            color={color || undefined}
            style={{ display: "inline-block", verticalAlign: "middle" }}
          />
        ) : (
          <div className="prim-icon-placeholder">Pick an icon in the side panel</div>
        )}
      </div>
    </div>
  );
}
