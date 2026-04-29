import type { CSSProperties } from "react";
import { type Appearance, appearanceStyle } from "@/lib/appearance";

export type FinalCTAProps = {
  title: string;
  titleSize?: number;
  titleColor?: string;
  emphasis: string;
  emphasisColor?: string;
  lede: string;
  ledeColor?: string;
  primaryLabel: string;
  primaryHref?: string;
  primaryBgColor?: string;
  primaryTextColor?: string;
  secondaryLabel: string;
  secondaryHref?: string;
  secondaryBgColor?: string;
  secondaryTextColor?: string;
  cardBgColor?: string;
  sectionId?: string;
  appearance?: Appearance;
};

export function FinalCTA({
  title,
  titleSize,
  titleColor,
  emphasis,
  emphasisColor,
  lede,
  ledeColor,
  primaryLabel,
  primaryHref,
  primaryBgColor,
  primaryTextColor,
  secondaryLabel,
  secondaryHref,
  secondaryBgColor,
  secondaryTextColor,
  cardBgColor,
  sectionId,
  appearance,
}: FinalCTAProps) {
  const cardStyle: CSSProperties | undefined = cardBgColor
    ? { background: cardBgColor }
    : undefined;
  const h2Style: CSSProperties = {
    ...(titleSize && titleSize > 0 ? { fontSize: `${titleSize}px` } : {}),
    ...(titleColor ? { color: titleColor } : {}),
  };
  const emphasisStyle = emphasisColor ? { color: emphasisColor } : undefined;
  const ledeStyle = ledeColor ? { color: ledeColor } : undefined;
  const primaryStyle: CSSProperties = {
    ...(primaryBgColor ? { background: primaryBgColor } : {}),
    ...(primaryTextColor ? { color: primaryTextColor } : {}),
  };
  const secondaryStyle: CSSProperties = {
    ...(secondaryBgColor ? { background: secondaryBgColor } : {}),
    ...(secondaryTextColor ? { color: secondaryTextColor } : {}),
  };
  const primary = primaryHref ? (
    <a className="btn btn-on-primary" href={primaryHref} style={primaryStyle}>
      {primaryLabel}
    </a>
  ) : (
    <button type="button" className="btn btn-on-primary" style={primaryStyle}>
      {primaryLabel}
    </button>
  );
  const secondary = secondaryHref ? (
    <a className="btn btn-translucent" href={secondaryHref} style={secondaryStyle}>
      {secondaryLabel}
    </a>
  ) : (
    <button type="button" className="btn btn-translucent" style={secondaryStyle}>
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
        <div className="final-card" style={cardStyle}>
          <h2 style={h2Style}>
            {title}
            {emphasis && (
              <>
                <br />
                <em style={emphasisStyle}>{emphasis}</em>
              </>
            )}
          </h2>
          <p className="final-lede" style={ledeStyle}>{lede}</p>
          <div className="final-actions">
            {primary}
            {secondary}
          </div>
        </div>
      </div>
    </section>
  );
}
