import Link from "next/link";
import { DemoBanner } from "@/components/ui";
import { SiteNav } from "@/components/SiteNav";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">Skip to content</a>
        <DemoBanner />
        <header className="sticky top-0 z-40 border-b border-line/60 bg-white/85 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
            <Link href="/" className="flex items-center gap-2 text-[15px] font-semibold tracking-tight">
              <span aria-hidden className="grid h-7 w-7 place-items-center rounded-lg bg-ink text-[11px] font-bold text-white">PC</span>
              <span>SmartPC<span className="text-accent">_</span>Advisor</span>
            </Link>
            <SiteNav label="Primary" className="hidden gap-1 text-sm md:flex" />
            <Link href="/build" className="btn-primary !py-1.5 !px-4 text-sm">Build My PC</Link>
          </div>
          <SiteNav label="Primary mobile" className="no-scrollbar flex gap-1 overflow-x-auto border-t border-line/60 px-2 py-1 text-sm md:hidden" />
        </header>
        <main id="main" className="mx-auto min-h-[65vh] max-w-6xl px-4 sm:px-6">{children}</main>
        <footer className="mt-24 border-t border-line/70 bg-white px-4 py-10 text-center text-xs text-muted">
          <p>SmartPC_Advisor · Prices are recorded values with dates, not live prices. Compatibility is evaluated from recorded specifications.</p>
          <p className="mt-2"><Link href="/admin" className="underline">Administrator sign-in</Link></p>
        </footer>
    </>
  );
}
