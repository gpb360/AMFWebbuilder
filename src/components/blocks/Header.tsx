import { type Appearance, appearanceStyle } from "@/lib/appearance";

export type HeaderLink = { label: string; href: string };

export type HeaderProps = {
  logoText: string;
  logoImage: string;
  links: HeaderLink[];
  ctaLabel: string;
  ctaHref: string;
  sticky: boolean;
  appearance?: Appearance;
};

export function Header({
  logoText,
  logoImage,
  links,
  ctaLabel,
  ctaHref,
  sticky,
  appearance,
}: HeaderProps) {
  return (
    <header
      className={`block site-header${sticky ? " site-header-sticky" : ""}`}
      style={appearanceStyle(appearance)}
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
          {links.map((l, i) => (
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
