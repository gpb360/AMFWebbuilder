import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "CarDoor",
  description: "Sell your car with a market-backed offer.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
