import { type Appearance, appearanceStyle } from "@/lib/appearance";

export type ButtonBlockProps = {
  label: string;
  href: string;
  variant: "primary" | "secondary" | "ghost";
  newTab: boolean;
  align: "left" | "center" | "right";
  appearance?: Appearance;
};

export function ButtonBlock({
  label,
  href,
  variant,
  newTab,
  align,
  appearance,
}: ButtonBlockProps) {
  const cls = `btn btn-${variant === "secondary" ? "on-primary" : variant}`;
  const inner = href ? (
    <a
      className={cls}
      href={href}
      target={newTab ? "_blank" : undefined}
      rel={newTab ? "noreferrer" : undefined}
    >
      {label}
    </a>
  ) : (
    <button type="button" className={cls}>
      {label}
    </button>
  );

  return (
    <div className="prim prim-button" style={appearanceStyle(appearance)}>
      <div className="prim-inner container" style={{ textAlign: align }}>
        {inner}
      </div>
    </div>
  );
}
