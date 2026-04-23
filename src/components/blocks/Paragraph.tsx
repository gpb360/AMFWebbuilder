import { type Appearance, appearanceStyle } from "@/lib/appearance";

export type ParagraphProps = {
  text: string;
  size: "sm" | "md" | "lg";
  align: "left" | "center" | "right";
  appearance?: Appearance;
};

export function Paragraph({ text, size, align, appearance }: ParagraphProps) {
  return (
    <div className="prim prim-paragraph" style={appearanceStyle(appearance)}>
      <div className="prim-inner container" style={{ textAlign: align }}>
        <p className={`prim-p prim-p-${size}`}>{text}</p>
      </div>
    </div>
  );
}
