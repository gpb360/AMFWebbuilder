import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CarDoor",
  description: "Sell your car with a market-backed offer.",
};

// Preset font families available to marketers in the Appearance panel.
// Keep this list in sync with PRESET_FONTS in components/fields/FontField.tsx.
const GOOGLE_FONTS_HREF =
  "https://fonts.googleapis.com/css2?" +
  [
    "family=Plus+Jakarta+Sans:wght@500;600;700;800",
    "family=Manrope:wght@400;500;600;700",
    "family=Inter:wght@400;500;600;700",
    "family=Space+Grotesk:wght@400;500;600;700",
    "family=Playfair+Display:wght@400;500;600;700",
    "family=DM+Serif+Display:wght@400",
    "family=Bebas+Neue",
    "family=JetBrains+Mono:wght@400;500;600;700",
    "display=swap",
  ].join("&");

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href={GOOGLE_FONTS_HREF} />
      </head>
      <body>{children}</body>
    </html>
  );
}
