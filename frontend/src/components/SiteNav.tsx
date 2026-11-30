"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [["/", "Home"], ["/build", "Build PC"], ["/builder", "Builder"], ["/components", "Components"], ["/compare", "Compare"], ["/how-it-works", "How It Works"]];

/** Primary links, with the current section highlighted. */
export function SiteNav({ label, className }: { label: string; className: string }) {
  const path = usePathname();
  return (
    <nav aria-label={label} className={className}>
      {NAV.map(([href, text]) => {
        const here = href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`);
        return <Link key={href} href={href} aria-current={here ? "page" : undefined}
          className={`whitespace-nowrap rounded-full px-3 py-1.5 transition ${here ? "bg-accent/10 font-medium text-accent" : "text-muted hover:bg-surface hover:text-ink"}`}>{text}</Link>;
      })}
    </nav>
  );
}
