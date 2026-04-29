import { type Appearance, appearanceStyle } from "@/lib/appearance";

export type FAQItem = { question: string; answer: string };

export type FAQProps = {
  kicker: string;
  title: string;
  titleSize?: number;
  items: FAQItem[];
  sectionId?: string;
  appearance?: Appearance;
};

export function FAQ({ kicker, title, titleSize, items, sectionId, appearance }: FAQProps) {
  const h2Style =
    titleSize && titleSize > 0 ? { fontSize: `${titleSize}px` } : undefined;
  const faqItems = Array.isArray(items) ? items : [];

  return (
    <section id={sectionId || undefined} className="block faq" style={appearanceStyle(appearance)}>
      <div className="container faq-wrap">
        <div className="faq-head">
          <p className="kicker kicker-primary">{kicker}</p>
          <h2 style={h2Style}>{title}</h2>
        </div>
        <div className="faq-card">
          {faqItems.map((item, i) => (
            <details key={i} className="faq-item" open={i === 0}>
              <summary>{item.question}</summary>
              <div className="faq-body">{item.answer}</div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
