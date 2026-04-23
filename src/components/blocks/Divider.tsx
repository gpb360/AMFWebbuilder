import { type Appearance, appearanceStyle } from "@/lib/appearance";

export type DividerProps = {
  color: string;
  thickness: number;
  spacing: number;
  appearance?: Appearance;
};

export function Divider({ color, thickness, spacing, appearance }: DividerProps) {
  return (
    <div className="prim prim-divider" style={appearanceStyle(appearance)}>
      <div className="prim-inner container">
        <hr
          style={{
            border: 0,
            borderTop: `${thickness ?? 1}px solid ${color || "var(--outline-variant)"}`,
            margin: `${spacing ?? 16}px 0`,
          }}
        />
      </div>
    </div>
  );
}
