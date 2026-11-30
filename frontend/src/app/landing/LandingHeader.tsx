"use client";
import Link from "next/link";
import { useState } from "react";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";

const LINKS: [string, string][] = [["/build", "Build PC"], ["/components", "Components"], ["/compare", "Compare"], ["/how-it-works", "How it works"]];

export default function LandingHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="hdr">
      <div className="wrap">
        <Link href="/landing" className="logo"><i aria-hidden /><span>SmartPC<b>_</b>Advisor</span></Link>
        <nav className="nav" aria-label="Primary">{LINKS.map(([h, l]) => <Link key={h} href={h}>{l}</Link>)}</nav>
        <div className="acts">
          <ThemeSwitcher />
          <Link href="/admin" className="btn s sm">Admin sign in</Link>
          <Link href="/build" className="btn p sm">Build My PC</Link>
          <button className="menu-btn" aria-expanded={open} aria-controls="mnav" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
              {open ? <path d="M3 3l12 12M15 3L3 15" /> : <path d="M2 5h14M2 13h14" />}
            </svg>
          </button>
        </div>
      </div>
      <nav id="mnav" className={`mnav${open ? " open" : ""}`} aria-label="Primary mobile">
        {open && LINKS.map(([h, l]) => <Link key={h} href={h} onClick={() => setOpen(false)}>{l}</Link>)}
        {open && <Link href="/admin" onClick={() => setOpen(false)}>Admin sign in</Link>}
      </nav>
    </header>
  );
}
