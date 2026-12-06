import Link from "next/link";
import { MobileNav, SiteNav } from "@/components/SiteNav";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { TechBackground } from "@/components/TechBackground";
import { HardwareIcon } from "@/components/HardwareIcon";

const FOOTER: [string, [string, string][]][] = [
  ["Build", [["/build", "Build PC"], ["/builder", "PC Builder"], ["/compare", "Compare builds"]]],
  ["Explore", [["/components", "Components"], ["/how-it-works", "How it works"], ["/landing", "Overview"]]],
  ["Project", [["/admin", "Administrator sign-in"]]],
];

const Logo = () => (
  <Link href="/" className="flex items-center gap-2.5 text-base font-semibold tracking-tight">
    <span aria-hidden className="grid h-8 w-8 place-items-center rounded-lg bg-accent text-on-accent"><HardwareIcon name="cpu" className="h-5 w-5" strokeWidth={1.8} /></span>
    <span>SmartPC<span className="text-accent">_</span>Advisor</span>
  </Link>
);

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <TechBackground />
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-card focus:px-3 focus:py-2">Skip to content</a>
      <header className="sticky top-0 z-40 border-b border-line/70 bg-card/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <Logo />
          <SiteNav label="Primary" className="hidden gap-1 text-[15px] lg:flex" />
          <div className="flex items-center gap-2">
            <ThemeSwitcher />
            <Link href="/build" className="btn-primary hidden shrink-0 whitespace-nowrap !px-4 !py-2 text-[15px] xl:inline-flex">Build My PC</Link>
            <MobileNav />
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto min-h-[65vh] max-w-7xl px-4 sm:px-6">{children}</main>
      <footer className="mt-12 border-t border-line/70 bg-card/85 backdrop-blur-sm">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:grid-cols-5 sm:px-6">
          <div className="sm:col-span-2">
            <Logo />
            <p className="mt-3 max-w-sm text-sm text-muted">Prices are recorded values with dates, not live prices. Compatibility is evaluated from recorded specifications.</p>
          </div>
          {FOOTER.map(([title, links]) => (
            <nav key={title} aria-label={title}>
              <h2 className="label">{title}</h2>
              <ul className="mt-3 space-y-2 text-[15px] text-muted">
                {links.map(([href, text]) => <li key={href}><Link href={href} className="transition hover:text-accent">{text}</Link></li>)}
              </ul>
            </nav>
          ))}
        </div>
      </footer>
    </>
  );
}
