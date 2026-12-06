import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { THEME_SCRIPT } from "@/lib/theme";

const sans = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
  title: "SmartPC_Advisor — Build Smarter. Spend Better.",
  description: "Choose your budget and workload. Get a compatible PC build with transparent pricing and explained recommendations.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // the script below sets data-theme before React starts, hence suppressHydrationWarning
    <html lang="en" suppressHydrationWarning className={`${sans.variable} ${mono.variable}`}>
      <head><script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} /></head>
      <body>{children}</body>
    </html>
  );
}
