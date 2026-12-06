"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/Icon";

const NAV = [["/", "Home"], ["/build", "Build PC"], ["/builder", "Builder"], ["/components", "Components"], ["/compare", "Compare"], ["/how-it-works", "How It Works"]];
const isHere = (path: string, href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`));

/** Primary links, with the current section highlighted. */
export function SiteNav({ label, className }: { label: string; className: string }) {
  const path = usePathname();
  return (
    <nav aria-label={label} className={className}>
      {NAV.map(([href, text]) => {
        const here = isHere(path, href);
        return <Link key={href} href={href} aria-current={here ? "page" : undefined}
          className={`whitespace-nowrap rounded-lg px-3 py-1.5 transition ${here ? "bg-accent/10 font-medium text-accent" : "text-muted hover:bg-surface hover:text-ink"}`}>{text}</Link>;
      })}
    </nav>
  );
}

/** Menu button and drop-down list for screens narrower than the desktop navigation. */
export function MobileNav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [open]);
  return (
    <div className="lg:hidden">
      <button type="button" aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}
        className="grid h-9 w-9 place-items-center rounded-lg border border-line bg-surface/70 text-ink transition hover:border-accent/60">
        <Icon name={open ? "x" : "menu"} className="h-5 w-5" />
      </button>
      {open && (
        <nav id="mobile-menu" aria-label="Primary mobile" className="pop-in absolute inset-x-0 top-full border-b border-line bg-card px-4 pb-4 pt-2 shadow-lift">
          <ul className="mx-auto max-w-6xl space-y-1">
            {NAV.map(([href, text]) => (
              <li key={href}><Link href={href} aria-current={isHere(path, href) ? "page" : undefined}
                className={`block rounded-lg px-3 py-3 text-base ${isHere(path, href) ? "bg-accent/10 font-medium text-accent" : "text-ink hover:bg-surface"}`}>{text}</Link></li>
            ))}
            <li><Link href="/build" className="btn-primary mt-2 w-full">Build My PC</Link></li>
          </ul>
        </nav>
      )}
    </div>
  );
}
