"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { post } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { bdt, WORKLOADS } from "@/lib/format";
import { Notice } from "@/components/ui";
import { Icon, type IconName } from "@/components/Icon";
import { HardwareIcon } from "@/components/HardwareIcon";

const ICONS: Record<string, IconName> = { gaming: "game", programming: "code", editing: "film", office: "book", general: "home" };
const TINT: Record<string, string> = { gaming: "#ff3b30", programming: "#0071e3", editing: "#af52de", office: "#34c759", general: "#ff9500" };
const STEPS: [string, IconName, string][] = [["Budget", "wallet", "How much do you want to spend?"], ["Purpose", "game", "What will you use it for?"], ["Preferences", "sliders", "Any preferences? All optional."]];
const SUGGEST = [50000, 80000, 120000, 200000];
const SL_MIN = 20000, SL_MAX = 400000, ARC = Math.PI * 120;
const TIERS = [
  { max: 50000, name: "Entry", color: "#34c759", note: "Office, study and light 1080p gaming", icon: "ram" },
  { max: 90000, name: "Mainstream", color: "#0071e3", note: "Smooth 1080p gaming and everyday creative work", icon: "cpu" },
  { max: 150000, name: "Performance", color: "#af52de", note: "High-refresh 1080p, 1440p gaming, 4K editing", icon: "gpu" },
  { max: Infinity, name: "Enthusiast", color: "#ff3b30", note: "4K gaming, heavy rendering and VMs", icon: "motherboard" },
] as const;

const BRAND: Record<string, string> = { any: "", intel: "#0071c5", amd: "#ed1c24", nvidia: "#76b900" };
function PrefTile({ icon, label, value, color, on, fill }: { icon: React.ComponentProps<typeof HardwareIcon>["name"]; label: string; value: string; color?: string; on: boolean; fill?: number }) {
  const c = on ? color || "rgb(var(--c-accent))" : undefined;
  return (
    <div className="flex flex-col items-center rounded-2xl bg-card p-3 text-center shadow-soft ring-1 ring-line/60 transition-colors duration-300" style={on ? { boxShadow: `0 0 0 2px ${c}, 0 8px 22px -10px ${c}` } : undefined}>
      <span key={value} className="bump grid h-12 w-12 place-items-center transition-colors duration-300" style={{ color: c ?? "rgb(var(--c-muted))" }}>
        <HardwareIcon name={icon} className="h-9 w-9" />
      </span>
      <span className="mt-1 text-xs text-muted">{label}</span>
      <span key={"v" + value} className="pop-in text-sm font-semibold" style={{ color: c }}>{value}</span>
      {fill != null && <span aria-hidden className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-line/70"><span className="block h-full rounded-full transition-all duration-500" style={{ width: `${fill * 100}%`, background: c }} /></span>}
    </div>
  );
}

function useTween(target: number) {
  const [v, setV] = useState(target); const cur = useRef(target);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { cur.current = target; setV(target); return; }
    let raf = 0;
    const tick = () => { cur.current += (target - cur.current) * 0.25; if (Math.abs(target - cur.current) < 1) cur.current = target; setV(Math.round(cur.current)); if (cur.current !== target) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, [target]);
  return v;
}

const MIN_INPUT = 15000, MAX_INPUT = 5000000;

function Seg<T extends string | boolean | null>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: [T, string][]; label: string }) {
  return (
    <fieldset>
      <legend className="mb-2 text-[15px] font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([v, t]) => (
          <button type="button" key={String(v)} aria-pressed={value === v} onClick={() => onChange(v)}
            className={`rounded-full border px-4 py-2 text-[15px] transition ${value === v ? "border-accent bg-accent text-on-accent shadow-soft bump" : "border-line bg-card hover:border-accent/50 hover:bg-surface"}`}>{t}</button>
        ))}
      </div>
    </fieldset>
  );
}

export default function BuildPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [budgetText, setBudgetText] = useState("80000");
  const [primary, setPrimary] = useState("");
  const [secondary, setSecondary] = useState("");
  const [resolution, setResolution] = useState("1080p");
  const [detail, setDetail] = useState("");
  const [prefs, setPrefs] = useState<any>({ cpu_brand: "any", gpu_brand: "any", wifi: false, rgb: null, case_size: "any", upgrade_priority: false, storage_gb: null });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const budget = Number(budgetText.replace(/,/g, ""));
  const budgetErr = !budgetText.trim() || Number.isNaN(budget) ? "Enter a number, for example 80000."
    : budget < MIN_INPUT ? `The minimum accepted amount is ${bdt(MIN_INPUT)}.` : budget > MAX_INPUT ? `The maximum accepted amount is ${bdt(MAX_INPUT)}.` : "";

  const sl = Math.min(Math.max(budget || SL_MIN, SL_MIN), SL_MAX);
  const pct = ((sl - SL_MIN) / (SL_MAX - SL_MIN)) * 100;
  const shown = useTween(sl);
  const tierIdx = TIERS.findIndex((t) => sl < t.max);
  const tier = TIERS[tierIdx];
  const [drag, setDrag] = useState(false);
  const gauge = useRef<SVGSVGElement>(null);
  const fromPointer = (e: React.PointerEvent) => {
    const r = gauge.current!.getBoundingClientRect(); const k = 300 / r.width;
    const x = (e.clientX - r.left) * k - 150, y = 150 - (e.clientY - r.top) * k;
    const ang = y <= 0 ? (x < 0 ? Math.PI : 0) : Math.atan2(y, x);
    const v = SL_MIN + (1 - ang / Math.PI) * (SL_MAX - SL_MIN);
    setBudgetText(String(Math.min(SL_MAX, Math.max(SL_MIN, Math.round(v / 5000) * 5000))));
  };

  const minBudget: number | null = useApi<any>(`/api/recommendations/minimum-budget?workload=${primary || "general"}`).data?.minimum_budget ?? null;

  async function generate() {
    setBusy(true); setErr("");
    try {
      const body = { budget, primary, secondary: secondary || null, resolution, detail: detail || null, preferences: prefs };
      const res = await post("/api/recommendations", body);
      sessionStorage.setItem("spa:last", JSON.stringify(res));
      router.push("/results");
    } catch (e: any) { setErr(e.message); setBusy(false); }
  }

  return (
    <div className={`mx-auto py-8 text-center transition-[max-width] duration-300 sm:py-10 ${step === 2 ? "max-w-6xl" : "max-w-3xl"}`}>
      <div className="flex items-center justify-center gap-4 text-left sm:gap-5">
        <span className="rise grid h-14 w-14 shrink-0 place-items-center rounded-full bg-accent text-on-accent shadow-glow sm:h-16 sm:w-16"><HardwareIcon name="cpu" className="h-7 w-7 sm:h-8 sm:w-8" strokeWidth={1.6} /></span>
        <div>
          <h1 className="rise text-3xl font-semibold tracking-tight sm:text-4xl" style={{ animationDelay: ".08s" }}>Build My PC</h1>
          <p className="rise mt-1 text-lg text-muted sm:text-xl" style={{ animationDelay: ".16s" }} aria-live="polite">{STEPS[step - 1][2]}</p>
        </div>
      </div>

      <ol className="rise mx-auto mt-8 flex max-w-md justify-between" aria-label="Progress" style={{ animationDelay: ".24s" }}>
        {STEPS.map(([t, icon], i) => {
          const done = step > i + 1, here = step === i + 1;
          return (
            <li key={t} aria-current={here ? "step" : undefined} className="flex-1">
              <button type="button" disabled={!done} onClick={() => setStep(i + 1)} className={`group mx-auto flex flex-col items-center gap-2 rounded-xl px-3 py-1 transition ${here ? "text-ink" : done ? "text-accent hover:opacity-80" : "text-muted/60"} disabled:cursor-default`}>
                <span className="relative grid h-14 w-14 place-items-center">
                  <Icon name={done ? "check" : icon} className={`h-9 w-9 transition-transform duration-300 ${here ? "scale-110 text-accent" : ""}`} />
                </span>
                <span className="text-base font-medium">{t}</span>
                <span aria-hidden className={`h-0.5 w-8 rounded-full bg-accent transition-opacity ${here ? "opacity-100" : "opacity-0"}`} />
              </button>
            </li>
          );
        })}
      </ol>

      <div key={step} className="pop-in mt-8 rounded-3xl bg-surface/80 p-5 text-left shadow-soft sm:p-8">
        {step === 1 && (
          <section aria-labelledby="s1">
            <h2 id="s1" className="sr-only">Budget</h2>
            <label htmlFor="budget" className="block text-[15px] font-medium">Budget (BDT)</label>
            <div className="relative mt-2"><span className="absolute left-5 top-3.5 text-2xl text-muted">৳</span>
              <input id="budget" inputMode="numeric" className="input !rounded-2xl !py-3 pl-11 text-2xl font-semibold" value={budgetText} onChange={(e) => setBudgetText(e.target.value)} aria-invalid={!!budgetErr} aria-describedby="budget-help" /></div>
            <div className="relative mx-auto mt-6 w-full max-w-md select-none" style={{ ["--tc" as any]: tier.color }}>
              <svg ref={gauge} viewBox="0 0 300 175" className="w-full touch-none cursor-pointer" aria-hidden
                onPointerDown={(e) => { (e.currentTarget as Element).setPointerCapture(e.pointerId); setDrag(true); fromPointer(e); }}
                onPointerMove={(e) => { if (drag) fromPointer(e); }} onPointerUp={() => setDrag(false)} onPointerCancel={() => setDrag(false)}>
                <path d="M30 150 A120 120 0 0 1 270 150" fill="none" stroke="rgb(var(--c-line))" strokeOpacity=".7" strokeWidth="26" strokeLinecap="round" />
                <path d="M30 150 A120 120 0 0 1 270 150" fill="none" stroke={tier.color} strokeWidth="26" strokeLinecap="round"
                  strokeDasharray={ARC} strokeDashoffset={ARC * (1 - pct / 100)} style={{ transition: drag ? "none" : "stroke-dashoffset .35s ease, stroke .3s" }} />
                <circle cx={150 - 120 * Math.cos(Math.PI * pct / 100)} cy={150 - 120 * Math.sin(Math.PI * pct / 100)} r={drag ? 15 : 12} fill="#fff" stroke={tier.color} strokeWidth="5"
                  style={{ filter: "drop-shadow(0 2px 4px rgba(0,0,0,.3))", transition: "r .15s" }} />
              </svg>
              <div className="pointer-events-none absolute inset-x-0 bottom-1 text-center">
                <div className="text-sm text-muted">{Math.round(pct)}% of max</div>
                <div className="text-3xl font-semibold tabular-nums tracking-tight">{bdt(shown)}</div>
              </div>
              <span aria-hidden className="pointer-events-none absolute right-0 top-2 rounded-2xl bg-card px-3 py-1.5 text-center text-xs shadow-soft ring-1 ring-line/60">
                <span className="block text-muted">{bdt(SL_MAX - sl)} to max</span><b key={tier.name} className="pop-in block text-sm" style={{ color: tier.color }}>{tier.name}</b>
              </span>
              <div aria-hidden className="mt-1 flex justify-between px-3 text-xs text-muted"><span>{bdt(SL_MIN)}</span><span>{bdt(SL_MAX)}</span></div>
              <input type="range" aria-label="Budget slider" className="sr-only" min={SL_MIN} max={SL_MAX} step={5000} value={sl} onChange={(e) => setBudgetText(e.target.value)} />
            </div>

            <div className="mt-4 flex items-center gap-4 rounded-2xl bg-card p-4 shadow-soft" aria-live="polite">
              <span key={tier.name} className="pop-in grid h-12 w-12 shrink-0 place-items-center rounded-xl text-white" style={{ background: tier.color }}><HardwareIcon name={tier.icon} className="h-7 w-7" /></span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2"><span key={tier.name} className="pop-in text-lg font-semibold" style={{ color: tier.color }}>{tier.name}</span>
                  <span aria-hidden className="ml-auto flex gap-1">{TIERS.map((t, i) => <span key={t.name} className="h-1.5 w-6 rounded-full transition-colors duration-300" style={{ background: i <= tierIdx ? tier.color : "rgb(var(--c-line))" }} />)}</span></div>
                <p className="text-sm text-muted">{tier.note}</p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {SUGGEST.map((s) => <button key={s} type="button" onClick={() => setBudgetText(String(s))} className={`rounded-full border px-4 py-1.5 text-[15px] transition active:scale-95 hover:border-accent/60 ${budget === s ? "border-accent bg-accent/10 text-accent" : "border-line bg-card"}`}>{bdt(s)}</button>)}
            </div>
            <div id="budget-help" className="mt-4 space-y-2">
              {budgetErr && <Notice kind="error">{budgetErr}</Notice>}
              {!budgetErr && minBudget != null && budget < minBudget && <Notice kind="warn">The cheapest valid build in the catalog costs about {bdt(minBudget)}. You can continue and see the gap explained.</Notice>}
              {minBudget != null && <p className="meta">Catalog minimum: {bdt(minBudget)} (general use).</p>}
            </div>
            <button className="btn-pill-fill mx-auto mt-6 flex w-fit !px-7 !py-2.5 !text-base" disabled={!!budgetErr} onClick={() => setStep(2)}>Continue <Icon name="arrow" className="h-5 w-5" /></button>
          </section>
        )}

        {step === 2 && (
          <section aria-labelledby="s2">
            <h2 id="s2" className="sr-only">Main purpose</h2>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5" role="radiogroup" aria-label="Main purpose">
              {WORKLOADS.map((w) => (
                <button key={w.id} role="radio" aria-checked={primary === w.id} onClick={() => { setPrimary(w.id); if (secondary === w.id) setSecondary(""); }}
                  className={`group flex flex-col items-center rounded-2xl bg-card p-5 text-center shadow-soft transition duration-200 hover:-translate-y-0.5 hover:shadow-lift ${primary === w.id ? "ring-2 ring-accent" : "ring-1 ring-line/60"}`}>
                  <span className="grid h-14 w-14 place-items-center transition-transform duration-200 group-hover:scale-110" style={{ color: TINT[w.id] }}><Icon name={ICONS[w.id]} className="h-11 w-11" /></span>
                  <span className="mt-3 text-base font-medium leading-snug text-accent">{w.name}</span>
                  <span className="mt-1 text-sm text-muted">{w.desc}</span>
                </button>
              ))}
            </div>
            {primary && (
              <div className="pop-in mt-6 space-y-5">
                <Seg label="Also used for (optional)" value={secondary} onChange={setSecondary}
                  options={[["", "None"], ...WORKLOADS.filter((w) => w.id !== primary).map((w) => [w.id, w.name] as [string, string])]} />
                {primary === "gaming" && <Seg label="Target resolution" value={resolution} onChange={setResolution} options={[["1080p", "1080p"], ["1440p", "1440p"], ["4k", "4K"]]} />}
                {primary === "programming" && <Seg label="Focus (optional)" value={detail} onChange={setDetail} options={[["", "Any"], ["General development", "General"], ["Android development", "Android"], ["Virtual machines", "VMs"], ["Data science", "Data science"]]} />}
                {primary === "editing" && <Seg label="Focus (optional)" value={detail} onChange={setDetail} options={[["", "Any"], ["Photo editing", "Photo"], ["Video editing 1080p", "Video 1080p"], ["Video editing 4K", "Video 4K"]]} />}
              </div>
            )}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button className="btn-pill-line !px-6 !py-2.5 !text-base" onClick={() => setStep(1)}><Icon name="back" className="h-5 w-5" />Back</button>
              <button className="btn-pill-fill !px-7 !py-2.5 !text-base" disabled={!primary} onClick={() => setStep(3)}>Continue <Icon name="arrow" className="h-5 w-5" /></button>
              <button className="px-2 text-[15px] font-medium text-accent hover:underline disabled:opacity-50" disabled={!primary || busy} onClick={generate}>{busy ? "Generating…" : "Skip preferences"}</button>
            </div>
            {err && <div className="mt-4"><Notice kind="error">{err}</Notice></div>}
          </section>
        )}

        {step === 3 && (
          <section aria-labelledby="s3">
            <h2 id="s3" className="sr-only">Preferences</h2>
            <div className="mb-6 grid grid-cols-3 gap-3 sm:grid-cols-6" aria-hidden>
              <PrefTile icon="cpu" label="CPU" value={prefs.cpu_brand === "any" ? "Any" : prefs.cpu_brand === "amd" ? "AMD" : "Intel"} color={BRAND[prefs.cpu_brand]} on={prefs.cpu_brand !== "any"} />
              <PrefTile icon="gpu" label="GPU" value={prefs.gpu_brand === "any" ? "Any" : prefs.gpu_brand === "amd" ? "AMD" : "NVIDIA"} color={BRAND[prefs.gpu_brand]} on={prefs.gpu_brand !== "any"} />
              <PrefTile icon="motherboard" label="Wi-Fi" value={prefs.wifi ? "Required" : "Not needed"} color="#0071e3" on={!!prefs.wifi} />
              <PrefTile icon="cooler" label="RGB" value={prefs.rgb === false ? "Off" : "Any"} color="#af52de" on={prefs.rgb === false} />
              <PrefTile icon="case" label="Case" value={prefs.case_size === "any" ? "Any" : prefs.case_size === "compact" ? "Compact" : "Standard"} color="#ff9500" on={prefs.case_size !== "any"} />
              <PrefTile icon="storage" label="Storage" value={prefs.storage_gb ? (prefs.storage_gb >= 1000 ? `${prefs.storage_gb / 1000} TB+` : `${prefs.storage_gb} GB+`) : "Any"} color="#34c759" on={!!prefs.storage_gb} fill={prefs.storage_gb ? Math.min(prefs.storage_gb / 2000, 1) : 0} />
            </div>
            <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
              <Seg label="CPU brand" value={prefs.cpu_brand} onChange={(v) => setPrefs({ ...prefs, cpu_brand: v })} options={[["any", "Any"], ["intel", "Intel"], ["amd", "AMD"]]} />
              <Seg label="GPU brand" value={prefs.gpu_brand} onChange={(v) => setPrefs({ ...prefs, gpu_brand: v })} options={[["any", "Any"], ["nvidia", "NVIDIA"], ["amd", "AMD"]]} />
              <Seg label="Wi-Fi" value={prefs.wifi} onChange={(v) => setPrefs({ ...prefs, wifi: v })} options={[[false, "Not needed"], [true, "Required"]]} />
              <Seg label="RGB lighting" value={prefs.rgb as boolean | null} onChange={(v) => setPrefs({ ...prefs, rgb: v })} options={[[null, "No preference"], [false, "Avoid RGB"]]} />
              <Seg label="Case size" value={prefs.case_size} onChange={(v) => setPrefs({ ...prefs, case_size: v })} options={[["any", "Any"], ["compact", "Compact"], ["standard", "Standard"]]} />
              <Seg label="Storage" value={prefs.storage_gb as number | null as any} onChange={(v: any) => setPrefs({ ...prefs, storage_gb: v })} options={[[null, "Any"], [500, "500 GB+"], [1000, "1 TB+"], [2000, "2 TB+"]] as any} />
            </div>
            {err && <div className="mt-6"><Notice kind="error">{err}</Notice></div>}
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button className="btn-pill-line !px-6 !py-2.5 !text-base" onClick={() => setStep(2)}><Icon name="back" className="h-5 w-5" />Back</button>
              <button className="btn-pill-fill !px-7 !py-2.5 !text-base" disabled={busy} onClick={generate}>{busy ? "Generating…" : "Generate my build"}</button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
