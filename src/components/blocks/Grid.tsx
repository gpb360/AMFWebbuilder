import { type Appearance, appearanceStyle } from "@/lib/appearance";
import type { JSX } from "react";

type SlotRenderer = React.ComponentType<{
  as?: keyof JSX.IntrinsicElements;
  className?: string;
  style?: React.CSSProperties;
}>;

export type GridProps = {
  items: SlotRenderer;
  minColumnWidth: number;
  gap: number;
  appearance?: Appearance;
};

export function Grid({ items: Items, minColumnWidth, gap, appearance }: GridProps) {
  const min = typeof minColumnWidth === "number" ? minColumnWidth : 240;
  const g = typeof gap === "number" ? gap : 24;

  return (
    <section className="block grid" style={appearanceStyle(appearance)}>
      <div className="container">
        <Items
          as="div"
          className="grid-wrapper"
          style={{
            display: "grid",
            gridTemplateColumns: `repeat(auto-fit, minmax(${min}px, 1fr))`,
            gap: `${g}px`,
          }}
        />
      </div>
    </section>
  );
}
