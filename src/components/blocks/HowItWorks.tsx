import { type Appearance, appearanceStyle } from "@/lib/appearance";

export type Step = { num: string; title: string; desc: string };

export type HowItWorksProps = {
  kicker: string;
  title: string;
  titleSize?: number;
  steps: Step[];
  sectionId?: string;
  appearance?: Appearance;
};

export function HowItWorks({ kicker, title, titleSize, steps, sectionId, appearance }: HowItWorksProps) {
  const h2Style =
    titleSize && titleSize > 0 ? { fontSize: `${titleSize}px` } : undefined;
  const stepItems = Array.isArray(steps) ? steps : [];

  return (
    <section id={sectionId || undefined} className="block how" style={appearanceStyle(appearance)}>
      <div className="container">
        <p className="kicker kicker-primary">{kicker}</p>
        <h2 style={h2Style}>{title}</h2>
        <div className="steps">
          {stepItems.map((step, i) => (
            <article key={i} className="step">
              <span className="step-num">{step.num}</span>
              <h3>{step.title}</h3>
              <p>{step.desc}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
