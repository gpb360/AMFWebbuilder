import { type Appearance, appearanceStyle } from "@/lib/appearance";

export type Quote = { quote: string; name: string; detail: string };

export type TestimonialsProps = {
  kicker: string;
  title: string;
  titleSize?: number;
  rating: string;
  ratingDetail: string;
  items: Quote[];
  sectionId?: string;
  appearance?: Appearance;
};

export function Testimonials({
  kicker,
  title,
  titleSize,
  rating,
  ratingDetail,
  items,
  sectionId,
  appearance,
}: TestimonialsProps) {
  const h2Style =
    titleSize && titleSize > 0 ? { fontSize: `${titleSize}px` } : undefined;
  const quotes = Array.isArray(items) ? items : [];

  return (
    <section id={sectionId || undefined} className="block tst" style={appearanceStyle(appearance)}>
      <div className="container">
        <div className="tst-head">
          <div>
            <p className="kicker kicker-primary">{kicker}</p>
            <h2 style={h2Style}>{title}</h2>
          </div>
          <div className="tst-rating" aria-label={`${rating} rating`}>
            <div className="tst-stars" aria-hidden="true">★★★★★</div>
            <div className="tst-score">{rating}</div>
            <div className="tst-note">{ratingDetail}</div>
          </div>
        </div>
        <div className="tst-grid">
          {quotes.map((q, i) => (
            <article key={i} className="tst-card">
              <p className="tst-quote">&ldquo;{q.quote}&rdquo;</p>
              <div className="tst-meta">
                <div className="tst-name">{q.name}</div>
                <div className="tst-detail">{q.detail}</div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
