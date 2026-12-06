import { useId } from "react";

/** Lit gaming-PC render for a build, in the same style as the hero demo: glass side panel, RGB fans, glowing GPU,
 *  RAM light bars, on a backlit desk. What is drawn follows the build's parts (GPU fan count, cooler type,
 *  RAM modules, PSU wattage); builds without a graphics card show the board's slot empty. */
export function PcMini({ build, tone = 0, className = "h-60 w-48", clean = false }: { build: any; tone?: number; className?: string; clean?: boolean }) {
  const id = useId().replace(/:/g, "");
  const c = build.components ?? {};
  const gpuPrice: number = c.gpu?.price ?? 0;
  const gpuFans = !c.gpu ? 0 : gpuPrice > 60000 ? 3 : 2;
  const dualCooler = !!c.cooler && (c.cooler.price ?? 0) > 6000;
  const sticks = Math.min(4, Math.max(1, Number(c.ram?.specs?.modules ?? 2)));
  const watts = c.psu?.specs?.watts;
  const A = tone ? "rgb(var(--c-accent2))" : "rgb(var(--c-accent))", B = tone ? "rgb(var(--c-accent))" : "rgb(var(--c-accent2))";

  const fan = (cx: number, cy: number, r: number, k: string, blades = 9) => (
    <g key={k}>
      <circle cx={cx} cy={cy} r={r} fill="#080b14" stroke={A} strokeWidth="1.6" filter={`url(#g${id})`} />
      {Array.from({ length: blades }, (_, i) => <path key={i} d={`M${cx} ${cy}q${r * .5} ${-r * .5} ${r * .85} ${-r * .1}q${-r * .4} ${r * .2} ${-r * .85} ${r * .1}z`} fill="#27344f" transform={`rotate(${(i * 360) / blades} ${cx} ${cy})`} />)}
      <circle cx={cx} cy={cy} r={r * .25} fill={B} />
    </g>
  );

  return (
    <svg viewBox="0 0 200 250" className={className} style={clean ? undefined : { borderRadius: 14, overflow: "hidden" }} role="img" aria-label={`${build.label || "Custom"} build: ${c.cpu?.name ?? "CPU"}${c.gpu ? `, ${c.gpu.name}` : ", integrated graphics"}`}>
      <defs>
        <radialGradient id={`bg${id}`} cx=".5" cy=".42" r=".6"><stop offset="0" stopColor={A} stopOpacity=".38" /><stop offset="1" stopColor={A} stopOpacity="0" /></radialGradient>
        <linearGradient id={`rgb${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={A} /><stop offset="1" stopColor={B} /></linearGradient>
        <linearGradient id={`desk${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={A} stopOpacity=".45" /><stop offset="1" stopColor="#0b0d14" stopOpacity=".9" /></linearGradient>
        <filter id={`g${id}`} x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="1.6" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        <filter id={`s${id}`}><feGaussianBlur stdDeviation="5" /></filter>
      </defs>
      {clean ? <ellipse cx="100" cy="232" rx="66" ry="6" fill="#000" opacity=".28" filter={`url(#s${id})`} /> : <>
        <rect width="200" height="250" rx="12" fill={`url(#bg${id})`} />
        <rect y="226" width="200" height="24" fill={`url(#desk${id})`} /><rect y="226" width="200" height="1" fill={A} opacity=".7" />
        <ellipse cx="100" cy="230" rx="62" ry="6" fill={A} opacity=".35" filter={`url(#s${id})`} />
      </>}
      {/* case */}
      <rect x="28" y="12" width="144" height="214" rx="10" fill="#0b0f1b" stroke="#41547d" strokeWidth="2" />
      <rect x="34" y="18" width="132" height="202" rx="6" fill="#070a14" stroke="#1b2540" />
      <rect x="31" y="30" width="2.5" height="178" rx="1" fill={`url(#rgb${id})`} filter={`url(#g${id})`} />
      {[56, 116, 176].map((y) => <circle key={y} cx="156" cy={y} r="9" fill="#080b14" stroke={A} strokeWidth="1.4" opacity=".85" filter={`url(#g${id})`} />)}
      {/* motherboard */}
      <rect x="44" y="26" width="104" height="146" rx="4" fill="#111b29" stroke="#23405a" />
      <rect x="46" y="28" width="16" height="52" rx="2" fill="#1d2942" stroke={A} strokeWidth=".8" />
      {[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x="48" y={32 + i * 7.5} width="12" height="1.5" fill={A} opacity=".6" />)}
      <rect x="68" y="40" width="30" height="30" rx="2" fill="#080b14" stroke="#2a3957" />
      {/* cooler */}
      {c.cooler || c.cpu?.specs?.stock_cooler ? (dualCooler
        ? <g><rect x="64" y="32" width="38" height="68" rx="6" fill="#141c30" stroke={A} strokeWidth="1.3" />{fan(83, 49, 13, "a", 11)}{fan(83, 83, 13, "b", 11)}</g>
        : <g><rect x="66" y="38" width="34" height="34" rx="5" fill="#141c30" stroke="#41547d" strokeWidth="1.3" />{fan(83, 55, 13, "a")}</g>)
        : <rect x="74" y="46" width="18" height="18" rx="2" fill="#6b7a99" />}
      {/* RAM */}
      {Array.from({ length: sticks }, (_, i) => (
        <g key={i}><rect x={112 + i * 8} y="32" width="6" height="58" rx="1.5" fill="#1b2540" stroke={i % 2 ? B : A} strokeWidth=".8" /><rect x={113 + i * 8} y="33" width="4" height="8" rx="1" fill={`url(#rgb${id})`} filter={`url(#g${id})`} /></g>
      ))}
      {/* storage */}
      {c.storage && <g><rect x="62" y="104" width="46" height="9" rx="2" fill="#222f4d" stroke={A} strokeWidth=".9" /><rect x="65" y="106" width="40" height="1.5" fill={`url(#rgb${id})`} /></g>}
      {/* graphics card */}
      {gpuFans > 0
        ? <g><rect x="40" y="122" width="108" height="32" rx="5" fill="#141c30" stroke={A} strokeWidth="1.6" /><rect x="40" y="122" width="108" height="3" rx="1.5" fill={`url(#rgb${id})`} filter={`url(#g${id})`} />
            {Array.from({ length: gpuFans }, (_, i) => fan(40 + (108 / (gpuFans * 2)) * (i * 2 + 1), 139, 11, `g${i}`, 11))}<rect x="36" y="119" width="4" height="38" rx="1" fill="#9aa8c4" /></g>
        : <rect x="52" y="140" width="84" height="6" rx="2" fill="#04070e" stroke="#2f3d5c" />}
      {/* power supply */}
      <rect x="44" y="186" width="92" height="30" rx="4" fill="#1c2640" stroke={c.psu ? "#e0b252" : "#41547d"} strokeWidth="1.4" />
      <circle cx="62" cy="201" r="10" fill="#080b14" stroke="#41547d" strokeWidth="1.4" /><circle cx="62" cy="201" r="2.5" fill="#e0b252" />
      <text x="80" y="206" fontSize="11" fontWeight="700" fill="#e0b252" fontFamily="ui-monospace, Menlo, monospace">{watts ? `${watts}W` : "PSU"}</text>
      {/* glass reflections */}
      <path d="M34 18h58L34 150z" fill="#fff" opacity=".07" /><path d="M110 18h30L34 214v-28z" fill="#fff" opacity=".04" />
    </svg>
  );
}
