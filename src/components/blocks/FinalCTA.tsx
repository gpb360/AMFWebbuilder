import { type Appearance, appearanceStyle } from "@/lib/appearance";

export type FinalCTAProps = {
  title: string;
  titleSize?: number;
  emphasis: string;
  lede: string;
  primaryLabel: string;
  primaryHref?: string;
  secondaryLabel: string;
  secondaryHref?: string;
  sectionId?: string;
  appearance?: Appearance;
};

export function FinalCTA({
  title,
  titleSize,
  emphasis,
  lede,
  primaryLabel,
  primaryHref,
  secondaryLabel,
  secondaryHref,
  sectionId,
  appearance,
}: FinalCTAProps) {
  const h2Style =
    titleSize && titleSize > 0 ? { fontSize: `${titleSize}px` } : undefined;
  const primary = primaryHref ? (
    <a className="btn btn-on-primary" href={primaryHref}>
      {primaryLabel}
    </a>
  ) : (
    <button type="button" className="btn btn-on-primary">
      {primaryLabel}
    </button>
  );
  const secondary = secondaryHref ? (
    <a className="btn btn-translucent" href={secondaryHref}>
      {secondaryLabel}
    </a>
  ) : (
    <button type="button" className="btn btn-translucent">
      {secondaryLabel}
    </button>
  );
  return (
    <section
      id={sectionId || undefined}
      className="block final"
      style={appearanceStyle(appearance)}
    >
      <div className="container">
        <div className="final-card">
          <h2 style={h2Style}>
            {title}
            {emphasis && (
              <>
                <br />
                <em>{emphasis}</em>
              </>
            )}
          </h2>
          <p className="final-lede">{lede}</p>
          <div className="final-actions">
            {primary}
            {secondary}
          </div>
        </div>
      </div>
    </section>
  );
}
