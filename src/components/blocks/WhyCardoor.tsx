import { type Appearance, appearanceStyle } from "@/lib/appearance";

export type WhyItem = { stat: string; suffix: string; title: string; desc: string };

export type WhyCardoorProps = {
  kicker: string;
  title: string;
  titleSize?: number;
  lede: string;
  items: WhyItem[];
  sectionId?: string;
  appearance?: Appearance;
};

export function WhyCardoor({
  kicker,
  title,
  titleSize,
  lede,
  items,
  sectionId,
  appearance,
}: WhyCardoorProps) {
  const h2Style =
    titleSize && titleSize > 0 ? { fontSize: `${titleSize}px` } : undefined;
  const whyItems = Array.isArray(items) ? items : [];

  return (
    <section id={sectionId || undefined} className="block why" style={appearanceStyle(appearance)}>
      <div className="container">
        <div className="why-head">
          <div>
            <p className="kicker kicker-primary">{kicker}</p>
            <h2 style={h2Style}>{title}</h2>
          </div>
          <p className="why-lede">{lede}</p>
        </div>
        <div className="why-grid">
          {whyItems.map((item, i) => (
            <div key={i} className="why-item">
              <div className="why-stat">
                <strong>{item.stat}</strong>
                {item.suffix && <span>{item.suffix}</span>}
              </div>
              <h3>{item.title}</h3>
              <p>{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
