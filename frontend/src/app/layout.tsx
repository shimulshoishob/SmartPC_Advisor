import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SmartPC_Advisor — Build Smarter. Spend Better.",
  description: "Choose your budget and workload. Get a compatible PC build with transparent pricing and explained recommendations.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
