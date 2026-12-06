import { Icon } from "@/components/Icon";
import { HardwareIcon } from "@/components/HardwareIcon";

/** A phone-style centre screen with feature cards fanned out behind it. Sample figures, for illustration. */
const Card = ({ className = "", style, children }: { className?: string; style?: React.CSSProperties; children: React.ReactNode }) => (
  <div className={`loop-bob relative shrink-0 overflow-hidden rounded-[28px] bg-card p-5 shadow-lift ring-1 ring-line/60 ${className}`} style={style}>{children}</div>
);

export function FeatureFan() {
  return (
    <div className="relative mx-auto flex max-w-6xl items-center justify-center py-6" role="img" aria-label="Preview of the build screens: budget, compatibility, score and power">
      {/* outer left: compatibility */}
      <Card className="z-0 -mr-8 hidden h-[17rem] w-64 !pr-14 md:block lg:-mr-10" style={{ animationDelay: ".3s" }}>
        <div className="text-sm font-semibold">Compatibility</div>
        <ul className="mt-3 space-y-2.5 text-sm">
          {["Socket matches", "Memory matches", "GPU fits case", "PSU headroom"].map((t) => (
            <li key={t} className="flex items-center gap-2"><span className="grid h-5 w-5 place-items-center rounded-full bg-[#34c759] text-white"><Icon name="check" className="h-3.5 w-3.5" /></span>{t}</li>
          ))}
        </ul>
        <div className="mt-4 rounded-xl bg-[#34c759]/12 px-3 py-1.5 text-sm font-medium text-[#1f9d45]">Compatible</div>
      </Card>

      {/* inner left: budget */}
      <Card className="z-[5] -mr-10 hidden h-[21rem] w-72 !pr-14 sm:block lg:-mr-12" style={{ animationDelay: ".9s" }}>
        <div className="text-sm font-semibold">Budget</div>
        <div className="mt-2 text-3xl font-semibold tabular-nums">৳69,700</div>
        <div className="text-sm text-muted">of ৳80,000</div>
        <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-line/60"><div className="h-full w-[87%] rounded-full bg-accent" /></div>
        <ul className="mt-5 space-y-3 text-sm">
          {([["cpu", "Ryzen 5 5500", "৳12,500"], ["gpu", "RX 7600", "৳36,000"], ["ram", "16 GB DDR4", "৳4,800"]] as const).map(([i, n, p]) => (
            <li key={n} className="flex items-center gap-2.5"><span className="grid h-8 w-8 place-items-center rounded-lg bg-surface text-accent"><HardwareIcon name={i} className="h-5 w-5" /></span><span className="flex-1">{n}</span><span className="tabular-nums text-muted">{p}</span></li>
          ))}
        </ul>
      </Card>

      {/* centre: device */}
      <div className="relative z-10 w-64 shrink-0 rounded-[44px] bg-[#0b0d14] p-2.5 shadow-[0_30px_80px_-20px_rgb(0_0_0/.55)] ring-1 ring-white/15 sm:w-72">
        <div className="relative overflow-hidden rounded-[34px] bg-[#0f1320] px-5 pb-6 pt-9 text-white">
          <span aria-hidden className="absolute left-1/2 top-2.5 h-5 w-20 -translate-x-1/2 rounded-full bg-black" />
          <div aria-hidden className="absolute -right-10 -top-10 h-44 w-44 rounded-full bg-accent/30 blur-3xl" />
          <div className="relative text-center">
            <div className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-accent text-on-accent"><HardwareIcon name="cpu" className="h-6 w-6" /></div>
            <div className="mt-2 text-lg font-semibold">Build My PC</div>
            <div className="text-xs text-white/60">How much do you want to spend?</div>
            <svg viewBox="0 0 300 175" className="mx-auto mt-3 w-full" aria-hidden>
              <path d="M30 150 A120 120 0 0 1 270 150" fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="24" strokeLinecap="round" />
              <path d="M30 150 A120 120 0 0 1 270 150" fill="none" stroke="#65a9ff" strokeWidth="24" strokeLinecap="round" strokeDasharray="377" strokeDashoffset="150" />
              <circle cx="104" cy="52" r="11" fill="#fff" stroke="#65a9ff" strokeWidth="5" />
            </svg>
            <div className="-mt-10 text-3xl font-semibold tabular-nums">৳80,000</div>
            <div className="mt-1 text-xs text-sky-300">Mainstream</div>
            <div className="mt-4 rounded-full bg-accent py-2 text-sm font-medium text-on-accent">Continue</div>
          </div>
        </div>
      </div>

      {/* inner right: score */}
      <Card className="z-[5] -ml-10 hidden h-[21rem] w-72 !pl-14 sm:block lg:-ml-12" style={{ animationDelay: "1.5s" }}>
        <div className="text-sm font-semibold">Score</div>
        <div className="mt-2 flex items-baseline gap-1"><span className="text-3xl font-semibold tabular-nums">82</span><span className="text-sm text-muted">/ 100</span></div>
        <ul className="mt-4 space-y-3.5 text-sm">
          {([["Workload fit", 88, "#0071e3"], ["Value", 91, "#34c759"], ["Budget use", 87, "#ff9500"], ["Upgrade potential", 55, "#af52de"]] as const).map(([l, v, c]) => (
            <li key={l}><div className="flex justify-between"><span>{l}</span><span className="tabular-nums text-muted">{v}</span></div><div className="mt-1 h-2 overflow-hidden rounded-full bg-line/60"><div className="h-full rounded-full" style={{ width: `${v}%`, background: c }} /></div></li>
          ))}
        </ul>
      </Card>

      {/* outer right: power */}
      <Card className="z-0 -ml-8 hidden h-[17rem] w-64 !pl-14 md:block lg:-ml-10" style={{ animationDelay: "2.1s" }}>
        <div className="flex items-center gap-2 text-sm font-semibold"><span className="text-[#ff9500]"><Icon name="bolt" className="h-5 w-5" /></span>Power</div>
        <div className="mt-3 text-3xl font-semibold tabular-nums">280 W</div>
        <div className="text-sm text-muted">estimated peak</div>
        <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-line/60"><div className="h-full w-[51%] rounded-full bg-[#34c759]" /></div>
        <div className="mt-2 flex justify-between text-xs text-muted"><span>0</span><span>550 W PSU</span></div>
        <p className="mt-3 text-sm text-muted">Recommended: 400 W or more.</p>
      </Card>
    </div>
  );
}
