import { type Appearance, appearanceStyle } from "@/lib/appearance";

type SlotRenderer = React.ComponentType<{ className?: string; style?: React.CSSProperties }>;

export type ColumnsProps = {
  columnCount: 1 | 2 | 3 | 4;
  gap: number;
  col1: SlotRenderer;
  col2: SlotRenderer;
  col3: SlotRenderer;
  col4: SlotRenderer;
  appearance?: Appearance;
};

export function Columns({
  columnCount,
  gap,
  col1: Col1,
  col2: Col2,
  col3: Col3,
  col4: Col4,
  appearance,
}: ColumnsProps) {
  const parsedCount = Number(columnCount);
  const count = parsedCount >= 1 && parsedCount <= 4 ? parsedCount : 2;
  const gridStyle: React.CSSProperties = {
    display: "grid",
    gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))`,
    gap: `${gap ?? 24}px`,
  };

  return (
    <section
      className={`block columns columns-${count}`}
      style={appearanceStyle(appearance)}
    >
      <div className="container">
        <div className="columns-grid" style={gridStyle}>
          <Col1 />
          {count >= 2 && <Col2 />}
          {count >= 3 && <Col3 />}
          {count >= 4 && <Col4 />}
        </div>
      </div>
    </section>
  );
}
