import { type Appearance, appearanceStyle } from "@/lib/appearance";

// Puck's slot field hands the render function a React component — not raw data.
// We type it as a component so we can render it with <Content />.
type SlotRenderer = React.ComponentType<{ className?: string; style?: React.CSSProperties }>;

export type SectionProps = {
  content: SlotRenderer;
  sectionId?: string;
  appearance?: Appearance;
};

export function Section({ content: Content, sectionId, appearance }: SectionProps) {
  return (
    <section
      id={sectionId || undefined}
      className="block section"
      style={appearanceStyle(appearance)}
    >
      <div className="container">
        <Content />
      </div>
    </section>
  );
}
