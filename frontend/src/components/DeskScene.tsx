import { HeroVideo } from "@/components/HeroVideo";

/** A monitor on a desk, lit from behind in the theme's accent colour, playing the hero clip.
 *  Drawn as SVG props around an HTML screen so the video stays sharp. Coordinates are in a 500 x 400 space. */
const pct = (v: number, of: number) => `${(v / of) * 100}%`;

export function DeskScene({ className = "" }: { className?: string }) {
  return (
    <div className={`relative aspect-[5/4] w-full overflow-hidden rounded-2xl border border-line/80 shadow-lift ${className}`}
      style={{ background: "radial-gradient(62% 58% at 50% 38%, rgb(var(--c-accent) / .42), rgb(var(--c-accent) / .12) 62%, rgb(var(--c-accent2) / .06) 100%), rgb(var(--c-surface))" }}>
      <svg viewBox="0 0 500 400" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <linearGradient id="desk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="rgb(var(--c-accent))" stopOpacity=".5" /><stop offset="1" stopColor="#0b0d14" stopOpacity=".92" /></linearGradient>
          <linearGradient id="metal" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8a90a0" /><stop offset=".5" stopColor="#c9ced9" /><stop offset="1" stopColor="#8a90a0" /></linearGradient>
        </defs>
        {/* desk */}
        <rect x="0" y="336" width="500" height="64" fill="url(#desk)" />
        <rect x="0" y="336" width="500" height="1.5" fill="rgb(var(--c-accent))" opacity=".6" />
        {/* stand */}
        <path d="M222 292h56l6 44h-68z" fill="url(#metal)" />
        <rect x="160" y="334" width="180" height="6" rx="3" fill="url(#metal)" />
        {/* keyboard and mouse */}
        <rect x="170" y="352" width="165" height="30" rx="4" fill="#d9dce4" opacity=".92" />
        {Array.from({ length: 3 }, (_, r) => Array.from({ length: 12 }, (_, c) => <rect key={`${r}${c}`} x={175 + c * 13.4} y={355.5 + r * 8.4} width="11" height="6" rx="1.2" fill="#a9afbd" />))}
        <ellipse cx="372" cy="366" rx="14" ry="9" fill="#d9dce4" opacity=".92" />
        {/* plant */}
        <rect x="18" y="292" width="30" height="44" rx="3" fill="#e5d9c3" opacity=".9" />
        {[[-30, 258], [-12, 246], [10, 250], [30, 262], [-44, 280]].map(([a, y], i) => <ellipse key={i} cx="33" cy={y + 22} rx="7" ry="20" fill="#2f6b3c" opacity=".95" transform={`rotate(${a} 33 292)`} />)}
        {/* lamp */}
        <rect x="462" y="190" width="3" height="146" fill="#1a1d26" /><rect x="446" y="330" width="34" height="6" rx="3" fill="#1a1d26" />
        <path d="M446 196a27 24 0 0 1 54 0z" fill="#1a1d26" /><ellipse cx="473" cy="198" rx="26" ry="3" fill="rgb(var(--c-accent))" opacity=".9" />
        {/* pen cup */}
        <rect x="402" y="306" width="24" height="30" rx="3" fill="#161922" />
        <path d="M410 306l-4-20M416 306l1-24M422 306l5-18" stroke="#2c303c" strokeWidth="3" strokeLinecap="round" />
      </svg>
      {/* monitor */}
      <div className="absolute rounded-[10px] bg-black p-[1.1%] shadow-[0_10px_40px_rgb(0_0_0/.45)]"
        style={{ left: pct(76, 500), top: pct(26, 400), width: pct(348, 500) }}>
        <HeroVideo className="!rounded-[4px] !border-0 !shadow-none" />
        <div className="h-[3.2%] min-h-2" />
      </div>
    </div>
  );
}
