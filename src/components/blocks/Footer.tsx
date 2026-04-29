import { type Appearance, appearanceStyle } from "@/lib/appearance";

export type FooterColumn = {
  heading: string;
  links: { label: string; href: string }[];
};

export type FooterProps = {
  brandText: string;
  brandTagline: string;
  columns: FooterColumn[];
  copyright: string;
  appearance?: Appearance;
};

export function Footer({
  brandText,
  brandTagline,
  columns,
  copyright,
  appearance,
}: FooterProps) {
  const footerColumns = Array.isArray(columns) ? columns : [];

  return (
    <footer className="block site-footer" style={appearanceStyle(appearance)}>
      <div className="container">
        <div className="site-footer-grid">
          <div className="site-footer-brand">
            <div className="site-footer-brand-name">{brandText}</div>
            {brandTagline && (
              <p className="site-footer-tagline">{brandTagline}</p>
            )}
          </div>
          {footerColumns.map((col, i) => (
            <div key={i} className="site-footer-col">
              <div className="site-footer-col-heading">{col.heading}</div>
              <ul>
                {(Array.isArray(col.links) ? col.links : []).map((link, j) => (
                  <li key={j}>
                    <a href={link.href || "#"}>{link.label}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        {copyright && (
          <div className="site-footer-meta">
            <p>{copyright}</p>
          </div>
        )}
      </div>
    </footer>
  );
}
