import type { CSSProperties } from "react";
import { type Appearance, appearanceStyle } from "@/lib/appearance";

export type HeaderLink = { label: string; href: string };

export type HeaderProps = {
  logoText: string;
  logoImage: string;
  logoTextColor?: string;
  links: HeaderLink[];
  navTextColor?: string;
  navHoverColor?: string;
  ctaLabel: string;
  ctaHref: string;
  ctaBgColor?: string;
  ctaTextColor?: string;
  sticky: boolean;
  appearance?: Appearance;
};

export function Header({
  logoText,
  logoImage,
  logoTextColor,
  links,
  navTextColor,
  navHoverColor,
  ctaLabel,
  ctaHref,
  ctaBgColor,
  ctaTextColor,
  sticky,
  appearance,
}: HeaderProps) {
  const navLinks = Array.isArray(links) ? links : [];
  const style = {
    ...appearanceStyle(appearance),
    ...(logoTextColor ? { "--header-logo-color": logoTextColor } : {}),
    ...(navTextColor ? { "--header-nav-color": navTextColor } : {}),
    ...(navHoverColor ? { "--header-nav-hover-color": navHoverColor } : {}),
    ...(ctaBgColor ? { "--header-cta-bg": ctaBgColor } : {}),
    ...(ctaTextColor ? { "--header-cta-color": ctaTextColor } : {}),
  } as CSSProperties;

  return (
    <header
      className={`block site-header${sticky ? " site-header-sticky" : ""}`}
      style={style}
    >
      <div className="container site-header-row">
        <a href="/" className="site-header-logo">
          {logoImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoImage} alt={logoText || "Logo"} />
          ) : (
            <span>{logoText}</span>
          )}
        </a>
        <nav className="site-header-nav" aria-label="Primary">
          {navLinks.map((l, i) => (
            <a key={i} href={l.href || "#"}>
              {l.label}
            </a>
          ))}
        </nav>
        {ctaLabel && (
          <a className="btn btn-primary site-header-cta" href={ctaHref || "#"}>
            {ctaLabel}
          </a>
        )}
      </div>
    </header>
  );
}
