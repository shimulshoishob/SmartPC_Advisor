import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { DemoBanner } from "@/components/ui";

export const metadata: Metadata = {
  title: "SmartPC_Advisor — Build Smarter. Spend Better.",
  description: "Choose your budget and workload. Get a compatible PC build with transparent pricing and explained recommendations.",
};

const NAV = [["/", "Home"], ["/build", "Build PC"], ["/components", "Components"], ["/compare", "Compare"], ["/how-it-works", "How It Works"]];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">Skip to content</a>
        <DemoBanner />
        <header className="sticky top-0 z-40 border-b border-line/70 bg-white/85 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
            <Link href="/" className="text-[15px] font-semibold tracking-tight">SmartPC<span className="text-accent">_</span>Advisor</Link>
            <nav aria-label="Primary" className="hidden gap-7 text-sm text-muted md:flex">
              {NAV.map(([h, l]) => <Link key={h} href={h} className="hover:text-ink">{l}</Link>)}
            </nav>
            <Link href="/build" className="btn-primary !py-1.5 !px-4 text-sm">Build My PC</Link>
          </div>
          <nav aria-label="Primary mobile" className="flex gap-5 overflow-x-auto border-t border-line/60 px-4 py-2 text-sm text-muted md:hidden">
            {NAV.map(([h, l]) => <Link key={h} href={h} className="whitespace-nowrap">{l}</Link>)}
          </nav>
        </header>
        <main id="main" className="mx-auto max-w-6xl px-4 sm:px-6">{children}</main>
        <footer className="mt-24 border-t border-line py-10 text-center text-xs text-muted">
          <p>SmartPC_Advisor · Prices are recorded values with dates, not live prices. Compatibility is evaluated from recorded specifications.</p>
          <p className="mt-2"><Link href="/admin" className="underline">Administrator sign-in</Link></p>
        </footer>
      </body>
    </html>
  );
}
