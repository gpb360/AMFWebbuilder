import { type Appearance, appearanceStyle } from "@/lib/appearance";

export type HeroProps = {
  eyebrow: string;
  title: string;
  titleSize?: number;
  lede: string;
  ctaLabel: string;
  ctaHref?: string;
  sectionId?: string;
  appearance?: Appearance;
};

export function Hero({
  eyebrow,
  title,
  titleSize,
  lede,
  ctaLabel,
  ctaHref,
  sectionId,
  appearance,
}: HeroProps) {
  const h1Style =
    titleSize && titleSize > 0 ? { fontSize: `${titleSize}px` } : undefined;
  const cta = ctaHref ? (
    <a className="btn btn-primary" href={ctaHref}>
      {ctaLabel}
    </a>
  ) : (
    <button type="button" className="btn btn-primary">
      {ctaLabel}
    </button>
  );
  return (
    <section
      id={sectionId || undefined}
      className="block hero"
      style={appearanceStyle(appearance)}
    >
      <div className="container">
        <p className="kicker">{eyebrow}</p>
        <h1 style={h1Style}>{title}</h1>
        <p className="lede">{lede}</p>
        {cta}
      </div>
    </section>
  );
}
