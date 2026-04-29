import type { CSSProperties } from "react";
import { type Appearance, appearanceStyle } from "@/lib/appearance";

export type HeroProps = {
  eyebrow: string;
  eyebrowColor?: string;
  title: string;
  titleSize?: number;
  titleColor?: string;
  lede: string;
  ledeColor?: string;
  ctaLabel: string;
  ctaHref?: string;
  ctaBgColor?: string;
  ctaTextColor?: string;
  sectionId?: string;
  appearance?: Appearance;
};

export function Hero({
  eyebrow,
  eyebrowColor,
  title,
  titleSize,
  titleColor,
  lede,
  ledeColor,
  ctaLabel,
  ctaHref,
  ctaBgColor,
  ctaTextColor,
  sectionId,
  appearance,
}: HeroProps) {
  const h1Style: CSSProperties = {
    ...(titleSize && titleSize > 0 ? { fontSize: `${titleSize}px` } : {}),
    ...(titleColor ? { color: titleColor } : {}),
  };
  const eyebrowStyle = eyebrowColor ? { color: eyebrowColor } : undefined;
  const ledeStyle = ledeColor ? { color: ledeColor } : undefined;
  const ctaStyle: CSSProperties = {
    ...(ctaBgColor ? { backgroundColor: ctaBgColor } : {}),
    ...(ctaTextColor ? { color: ctaTextColor } : {}),
  };
  const backgroundImage = typeof appearance?.bgImage === "string"
    ? appearance.bgImage.trim()
    : "";
  const backgroundImageOpacity = percentToOpacity(
    appearance?.bgImageOpacity,
    100
  );
  const overlayColor = typeof appearance?.bgOverlay === "string"
    ? appearance.bgOverlay.trim()
    : "";
  const overlayOpacity = percentToOpacity(appearance?.bgOverlayOpacity, 0);
  const sectionAppearance = appearance
    ? { ...appearance, bgImage: "" }
    : undefined;
  const sectionStyle: CSSProperties = {
    ...appearanceStyle(sectionAppearance),
    isolation: "isolate",
    position: "relative",
  };
  const cta = ctaHref ? (
    <a
      className="btn btn-primary"
      data-cardoor-inspector-part="button"
      href={ctaHref}
      style={ctaStyle}
    >
      {ctaLabel}
    </a>
  ) : (
    <button
      type="button"
      className="btn btn-primary"
      data-cardoor-inspector-part="button"
      style={ctaStyle}
    >
      {ctaLabel}
    </button>
  );
  return (
    <section
      id={sectionId || undefined}
      className="block hero"
      data-cardoor-inspector-part="section"
      style={sectionStyle}
    >
      {backgroundImage ? (
        <div
          aria-hidden="true"
          style={{
            backgroundImage: `url(${backgroundImage})`,
            backgroundPosition: "center",
            backgroundRepeat: "no-repeat",
            backgroundSize: "cover",
            inset: 0,
            opacity: backgroundImageOpacity,
            pointerEvents: "none",
            position: "absolute",
            zIndex: -2,
          }}
        />
      ) : null}
      {overlayColor && overlayOpacity > 0 ? (
        <div
          aria-hidden="true"
          style={{
            backgroundColor: overlayColor,
            inset: 0,
            opacity: overlayOpacity,
            pointerEvents: "none",
            position: "absolute",
            zIndex: -1,
          }}
        />
      ) : null}
      <div className="container" style={{ position: "relative", zIndex: 1 }}>
        <p
          className="kicker"
          data-cardoor-inspector-part="eyebrow"
          style={eyebrowStyle}
        >
          {eyebrow}
        </p>
        <h1 data-cardoor-inspector-part="title" style={h1Style}>
          {title}
        </h1>
        <p
          className="lede"
          data-cardoor-inspector-part="lede"
          style={ledeStyle}
        >
          {lede}
        </p>
        {cta}
      </div>
    </section>
  );
}

function percentToOpacity(value: unknown, fallback: number) {
  const percent = typeof value === "number" && Number.isFinite(value)
    ? value
    : fallback;
  return Math.max(0, Math.min(100, percent)) / 100;
}
