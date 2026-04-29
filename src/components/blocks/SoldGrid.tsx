import { type Appearance, appearanceStyle } from "@/lib/appearance";

export type SoldItem = { who: string; model: string; price: string };

export type SoldGridProps = {
  kicker: string;
  title: string;
  titleSize?: number;
  items: SoldItem[];
  sectionId?: string;
  appearance?: Appearance;
};

export function SoldGrid({ kicker, title, titleSize, items, sectionId, appearance }: SoldGridProps) {
  const h2Style =
    titleSize && titleSize > 0 ? { fontSize: `${titleSize}px` } : undefined;
  const soldItems = Array.isArray(items) ? items : [];

  return (
    <section id={sectionId || undefined} className="block sold" style={appearanceStyle(appearance)}>
      <div className="container">
        <div className="sold-head">
          <p className="kicker kicker-primary">{kicker}</p>
          <h2 style={h2Style}>{title}</h2>
        </div>
        <div className="sold-grid">
          {soldItems.map((item, i) => (
            <div key={i} className="sold-item">
              <div className="sold-thumb" aria-hidden="true" />
              <div className="sold-who">{item.who}</div>
              <div className="sold-model">{item.model}</div>
              <div className="sold-price">{item.price}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
