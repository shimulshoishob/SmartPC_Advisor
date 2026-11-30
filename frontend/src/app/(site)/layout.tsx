import Link from "next/link";
import { SiteNav } from "@/components/SiteNav";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";

const FOOTER: [string, [string, string][]][] = [
  ["Build", [["/build", "Build PC"], ["/builder", "PC Builder"], ["/compare", "Compare builds"]]],
  ["Explore", [["/components", "Components"], ["/how-it-works", "How it works"], ["/landing", "Overview"]]],
  ["Project", [["/admin", "Administrator sign-in"]]],
];

const Logo = () => (
  <Link href="/" className="flex items-center gap-2 text-[15px] font-semibold tracking-tight">
    <span aria-hidden className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-accent to-accent2 text-[11px] font-bold text-on-accent shadow-soft">PC</span>
    <span>SmartPC<span className="text-accent">_</span>Advisor</span>
  </Link>
);

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-card focus:px-3 focus:py-2">Skip to content</a>
      <header className="sticky top-0 z-40 border-b border-line/60 bg-card/75 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Logo />
          <SiteNav label="Primary" className="hidden gap-1 text-sm lg:flex" />
          <div className="flex items-center gap-2">
            <ThemeSwitcher />
            <Link href="/build" className="btn-primary hidden !px-4 !py-1.5 text-sm sm:inline-flex">Build My PC</Link>
          </div>
        </div>
        <SiteNav label="Primary mobile" className="no-scrollbar flex gap-1 overflow-x-auto border-t border-line/60 px-2 py-1 text-sm lg:hidden" />
      </header>
      <main id="main" className="mx-auto min-h-[65vh] max-w-6xl px-4 sm:px-6">{children}</main>
      <footer className="mt-24 border-t border-line/70 bg-card/80">
        <div className="h-1 bg-gradient-to-r from-accent to-accent2" aria-hidden />
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:grid-cols-5 sm:px-6">
          <div className="sm:col-span-2">
            <Logo />
            <p className="mt-4 max-w-xs text-sm text-muted">Prices are recorded values with dates, not live prices. Compatibility is evaluated from recorded specifications.</p>
          </div>
          {FOOTER.map(([title, links]) => (
            <nav key={title} aria-label={title}>
              <h2 className="text-sm font-semibold">{title}</h2>
              <ul className="mt-3 space-y-2 text-sm text-muted">
                {links.map(([href, text]) => <li key={href}><Link href={href} className="transition hover:text-accent">{text}</Link></li>)}
              </ul>
            </nav>
          ))}
        </div>
      </footer>
    </>
  );
}
