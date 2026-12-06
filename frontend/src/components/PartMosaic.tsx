"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PartArt } from "@/components/PartArt";
import { Icon } from "@/components/Icon";
import { CATEGORY_LABEL } from "@/lib/format";

/** Edge-to-edge tiles, one per part type, around a call-to-action tile. Each tile changes slides on its own
 *  schedule (new colour, new accent, new caption); the pause button stops all of it. */
type Slide = { sub: string; bg: string; brand?: string };
type Tile = { id: string; dark?: boolean; span: string; slides: Slide[] };
const TILES: Tile[] = [
  { id: "cpu", dark: true, span: "col-span-1 lg:col-span-3", slides: [{ sub: "Processors", bg: "#7c69b8" }, { sub: "AMD Ryzen", bg: "#b3243a", brand: "AMD" }, { sub: "Intel Core", bg: "#1f6fd1", brand: "Intel" }] },
  { id: "motherboard", span: "col-span-1 lg:col-span-3", slides: [{ sub: "Boards", bg: "#e0f3fe" }, { sub: "AM4 and AM5", bg: "#fde0e4", brand: "AMD" }, { sub: "LGA1700", bg: "#dbe9fd", brand: "Intel" }] },
  { id: "gpu", dark: true, span: "col-span-2 lg:col-span-6", slides: [{ sub: "Graphics cards", bg: "#12aee8" }, { sub: "NVIDIA GeForce", bg: "#4c8c0a", brand: "NVIDIA" }, { sub: "AMD Radeon", bg: "#b3243a", brand: "AMD" }] },
  { id: "ram", span: "col-span-1 lg:col-span-3", slides: [{ sub: "Memory", bg: "#fdf0c8" }, { sub: "DDR4", bg: "#e0f3fe", brand: "Intel" }, { sub: "DDR5", bg: "#f1e0ff" }] },
  { id: "cta", dark: true, span: "order-last col-span-2 lg:order-none lg:col-span-6", slides: [] },
  { id: "storage", span: "col-span-1 lg:col-span-3", slides: [{ sub: "SSDs", bg: "#cdbcf5" }, { sub: "NVMe", bg: "#c4ecf5", brand: "Intel" }, { sub: "SATA", bg: "#ffe0c2", brand: "AMD" }] },
  { id: "psu", span: "col-span-1 lg:col-span-4", slides: [{ sub: "Power supplies", bg: "#ffd9b0" }, { sub: "Sized to your build", bg: "#fff0b8" }, { sub: "Room to upgrade", bg: "#d8f0d0", brand: "NVIDIA" }] },
  { id: "case", dark: true, span: "col-span-1 lg:col-span-4", slides: [{ sub: "Cases", bg: "#7c69b8" }, { sub: "Compact", bg: "#0f766e", brand: "NVIDIA" }, { sub: "Standard", bg: "#1f6fd1", brand: "Intel" }] },
  { id: "cooler", span: "col-span-2 lg:col-span-4", slides: [{ sub: "Cooling", bg: "#e0f3fe" }, { sub: "Quiet fans", bg: "#d8f5e6", brand: "NVIDIA" }, { sub: "Tower coolers", bg: "#ffe3ec", brand: "AMD" }] },
];
// the same product palette in every theme, so the tiles look like products and not like the interface
const ART = { "--art-body": "#2b3144", "--art-edge": "#566080", "--art-deep": "#12151f", "--art-metal": "#c9cfdd", "--art-light": "#eceff6", "--c-accent": "56 189 248" } as React.CSSProperties;
const STEP_MS = 1500;       // one tick
const TICKS_PER_SLIDE = 3;  // so a tile changes about every 4.5 seconds

export function PartMosaic() {
  const [paused, setPaused] = useState(true);
  const [onScreen, setOnScreen] = useState(false);
  const [tick, setTick] = useState(0);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => { setPaused(matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { threshold: .15 });
    io.observe(root.current!);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (paused || !onScreen) return;
    const t = setInterval(() => { if (!document.hidden) setTick((n) => n + 1); }, STEP_MS);
    return () => clearInterval(t);
  }, [paused, onScreen]);

  return (
    <div ref={root} className="relative overflow-hidden rounded-2xl border border-line/70 shadow-soft">
      <button type="button" onClick={() => setPaused(!paused)} aria-pressed={paused} aria-label={paused ? "Play tile animation" : "Pause tile animation"}
        className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-black/45 text-white backdrop-blur transition hover:bg-black/65">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>{paused ? <path d="M8 5v14l11-7z" /> : <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />}</svg>
      </button>
      <nav aria-label="Browse components by type" className="grid grid-cols-2 gap-1 bg-page lg:grid-cols-12">
        {TILES.map((t, i) => {
          if (t.id === "cta") return (
            <div key={t.id} className={`${t.span} flex min-h-[220px] flex-col items-center justify-center gap-3 p-8 text-center text-white sm:min-h-[260px]`} style={{ background: "#00214d" }}>
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Build yours.</h2>
              <p className="text-lg text-white/80">Pick a budget. We pick compatible parts.</p>
              <Link href="/build" className="mt-1 inline-flex items-center gap-2 rounded-full bg-[#0071e3] px-6 py-2.5 font-medium text-white transition hover:bg-[#0a84ff]">Build My PC <Icon name="arrow" className="h-4 w-4" /></Link>
            </div>
          );
          const n = t.slides.length;
          const at = Math.floor((tick + i * 2) / TICKS_PER_SLIDE) % n;
          const sub = t.dark ? "text-white/80" : "text-black/60";
          return (
            <Link key={t.id} href={`/components?category=${t.id}`} className={`${t.span} group relative block min-h-[220px] overflow-hidden transition-colors duration-[1200ms] ease-in-out sm:min-h-[260px]`}
              style={{ background: t.slides[at].bg, color: t.dark ? "#fff" : "#1d1d1f", ...ART }}>
              <div className="absolute left-5 top-4 z-10">
                <div className="text-xl font-semibold leading-tight sm:text-2xl">{CATEGORY_LABEL[t.id]}</div>
                <div className={`relative h-6 text-[15px] ${sub}`}>
                  {t.slides.map((s, k) => <span key={k} className={`absolute left-0 top-0 whitespace-nowrap transition duration-700 ${k === at ? "translate-y-0 opacity-100" : "translate-y-1.5 opacity-0"}`}>{s.sub}</span>)}
                </div>
              </div>
              <div className="absolute inset-x-0 bottom-0 top-14 grid place-items-center">
                {t.slides.map((s, k) => (
                  <div key={k} className={`col-start-1 row-start-1 w-full transition duration-[900ms] ease-out ${k === at ? "scale-100 opacity-100" : "scale-95 opacity-0"}`} aria-hidden={k !== at}>
                    <PartArt category={t.id} brand={s.brand} className="mx-auto h-auto w-full max-w-[460px] drop-shadow-[0_18px_22px_rgb(0_0_0/.28)] transition duration-300 group-hover:scale-[1.06]" />
                  </div>
                ))}
              </div>
              <span aria-hidden className="absolute bottom-3 right-3 z-10 grid h-8 w-8 place-items-center rounded-full bg-black/55 text-white opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100"><Icon name="arrow" className="h-4 w-4" /></span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
