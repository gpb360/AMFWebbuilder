import { type Appearance, appearanceStyle } from "@/lib/appearance";

export type HeroProps = {
  eyebrow: string;
  title: string;
  titleSize?: number;
  lede: string;
  ctaLabel: string;
  appearance?: Appearance;
};

export function Hero({
  eyebrow,
  title,
  titleSize,
  lede,
  ctaLabel,
  appearance,
}: HeroProps) {
  const h1Style =
    titleSize && titleSize > 0 ? { fontSize: `${titleSize}px` } : undefined;
  return (
    <section className="block hero" style={appearanceStyle(appearance)}>
      <div className="container">
        <p className="kicker">{eyebrow}</p>
        <h1 style={h1Style}>{title}</h1>
        <p className="lede">{lede}</p>
        <button type="button" className="btn btn-primary">
          {ctaLabel}
        </button>
      </div>
    </section>
  );
}
