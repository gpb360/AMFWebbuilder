import { type Appearance, appearanceStyle } from "@/lib/appearance";

export type FinalCTAProps = {
  title: string;
  titleSize?: number;
  emphasis: string;
  lede: string;
  primaryLabel: string;
  secondaryLabel: string;
  appearance?: Appearance;
};

export function FinalCTA({
  title,
  titleSize,
  emphasis,
  lede,
  primaryLabel,
  secondaryLabel,
  appearance,
}: FinalCTAProps) {
  const h2Style =
    titleSize && titleSize > 0 ? { fontSize: `${titleSize}px` } : undefined;
  return (
    <section className="block final" style={appearanceStyle(appearance)}>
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
            <button type="button" className="btn btn-on-primary">
              {primaryLabel}
            </button>
            <button type="button" className="btn btn-translucent">
              {secondaryLabel}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
