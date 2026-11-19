"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, post } from "@/lib/api";
import { bdt, WORKLOADS } from "@/lib/format";
import { Notice } from "@/components/ui";

const SUGGEST = [50000, 80000, 120000, 200000];
const MIN_INPUT = 15000, MAX_INPUT = 5000000;

function Seg<T extends string | boolean | null>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: [T, string][]; label: string }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([v, t]) => (
          <button type="button" key={String(v)} aria-pressed={value === v} onClick={() => onChange(v)}
            className={`rounded-full border px-4 py-2 text-sm ${value === v ? "border-accent bg-accent text-white" : "border-line hover:bg-surface"}`}>{t}</button>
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
  const [minBudget, setMinBudget] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const budget = Number(budgetText.replace(/,/g, ""));
  const budgetErr = !budgetText.trim() || Number.isNaN(budget) ? "Enter a number, for example 80000."
    : budget < MIN_INPUT ? `The minimum accepted amount is ${bdt(MIN_INPUT)}.` : budget > MAX_INPUT ? `The maximum accepted amount is ${bdt(MAX_INPUT)}.` : "";

  useEffect(() => {
    api(`/api/recommendations/minimum-budget?workload=${primary || "general"}`).then((r) => setMinBudget(r.minimum_budget)).catch(() => setMinBudget(null));
  }, [primary]);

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
    <div className="mx-auto max-w-2xl py-12">
      <ol className="mb-10 flex items-center gap-3 text-sm" aria-label="Progress">
        {["Budget", "Purpose", "Preferences"].map((t, i) => (
          <li key={t} aria-current={step === i + 1 ? "step" : undefined} className={`flex items-center gap-2 ${step === i + 1 ? "font-semibold text-ink" : "text-muted"}`}>
            <span className={`grid h-6 w-6 place-items-center rounded-full text-xs ${step >= i + 1 ? "bg-accent text-white" : "bg-surface"}`}>{i + 1}</span>{t}
          </li>
        ))}
      </ol>

      {step === 1 && (
        <section>
          <h1 className="h2">What’s your budget?</h1>
          <p className="mt-2 text-muted">In Bangladeshi Taka. We’ll tell you honestly if it isn’t enough.</p>
          <label htmlFor="budget" className="mt-8 block text-sm font-medium">Budget (BDT)</label>
          <div className="relative mt-2"><span className="absolute left-4 top-2.5 text-muted">৳</span>
            <input id="budget" inputMode="numeric" className="input pl-8 text-xl" value={budgetText} onChange={(e) => setBudgetText(e.target.value)} aria-invalid={!!budgetErr} aria-describedby="budget-help" /></div>
          <input type="range" aria-label="Budget slider" className="mt-5 w-full accent-[#0071e3]" min={20000} max={400000} step={5000}
            value={Math.min(Math.max(budget || 20000, 20000), 400000)} onChange={(e) => setBudgetText(e.target.value)} />
          <div className="mt-3 flex flex-wrap gap-2">
            {SUGGEST.map((s) => <button key={s} type="button" onClick={() => setBudgetText(String(s))} className="rounded-full border border-line px-4 py-1.5 text-sm hover:bg-surface">{bdt(s)}</button>)}
          </div>
          <div id="budget-help" className="mt-4 space-y-2">
            {budgetErr && <Notice kind="error">{budgetErr}</Notice>}
            {!budgetErr && minBudget != null && budget < minBudget && <Notice kind="warn">Heads up: the cheapest valid build in the current catalog costs about {bdt(minBudget)}. You can still continue and we’ll explain the gap.</Notice>}
            {minBudget != null && <p className="meta">Minimum supported budget in the current catalog: {bdt(minBudget)} (general use).</p>}
          </div>
          <button className="btn-primary mt-8" disabled={!!budgetErr} onClick={() => setStep(2)}>Continue</button>
        </section>
      )}

      {step === 2 && (
        <section>
          <h1 className="h2">What will you mainly use it for?</h1>
          <div className="mt-8 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Main purpose">
            {WORKLOADS.map((w) => (
              <button key={w.id} role="radio" aria-checked={primary === w.id} onClick={() => { setPrimary(w.id); if (secondary === w.id) setSecondary(""); }}
                className={`rounded-xl2 border p-5 text-left transition ${primary === w.id ? "border-accent ring-2 ring-accent/30" : "border-line hover:bg-surface"}`}>
                <div className="font-semibold">{w.name}</div><div className="mt-1 text-sm text-muted">{w.desc}</div>
              </button>
            ))}
          </div>
          {primary && (
            <div className="mt-8 space-y-6">
              <Seg label="Also used for (optional)" value={secondary} onChange={setSecondary}
                options={[["", "None"], ...WORKLOADS.filter((w) => w.id !== primary).map((w) => [w.id, w.name] as [string, string])]} />
              {primary === "gaming" && <Seg label="Target resolution" value={resolution} onChange={setResolution} options={[["1080p", "1080p"], ["1440p", "1440p"], ["4k", "4K"]]} />}
              {primary === "programming" && <Seg label="Focus (optional)" value={detail} onChange={setDetail} options={[["", "Any"], ["General development", "General"], ["Android development", "Android"], ["Virtual machines", "VMs"], ["Data science", "Data science"]]} />}
              {primary === "editing" && <Seg label="Focus (optional)" value={detail} onChange={setDetail} options={[["", "Any"], ["Photo editing", "Photo"], ["Video editing 1080p", "Video 1080p"], ["Video editing 4K", "Video 4K"]]} />}
            </div>
          )}
          <div className="mt-8 flex gap-3"><button className="btn-ghost" onClick={() => setStep(1)}>Back</button><button className="btn-primary" disabled={!primary} onClick={() => setStep(3)}>Continue</button></div>
        </section>
      )}

      {step === 3 && (
        <section>
          <h1 className="h2">Any preferences?</h1>
          <p className="mt-2 text-muted">All optional. Skip anything you don’t care about.</p>
          <div className="mt-8 space-y-6">
            <Seg label="CPU brand" value={prefs.cpu_brand} onChange={(v) => setPrefs({ ...prefs, cpu_brand: v })} options={[["any", "Any"], ["intel", "Intel"], ["amd", "AMD"]]} />
            <Seg label="GPU brand" value={prefs.gpu_brand} onChange={(v) => setPrefs({ ...prefs, gpu_brand: v })} options={[["any", "Any"], ["nvidia", "NVIDIA"], ["amd", "AMD"]]} />
            <Seg label="Wi-Fi" value={prefs.wifi} onChange={(v) => setPrefs({ ...prefs, wifi: v })} options={[[false, "Not needed"], [true, "Required"]]} />
            <Seg label="RGB lighting" value={prefs.rgb as boolean | null} onChange={(v) => setPrefs({ ...prefs, rgb: v })} options={[[null, "No preference"], [false, "Avoid RGB"]]} />
            <Seg label="Case size" value={prefs.case_size} onChange={(v) => setPrefs({ ...prefs, case_size: v })} options={[["any", "Any"], ["compact", "Compact"], ["standard", "Standard"]]} />
            <Seg label="Storage" value={prefs.storage_gb as number | null as any} onChange={(v: any) => setPrefs({ ...prefs, storage_gb: v })} options={[[null, "Any"], [500, "500 GB+"], [1000, "1 TB+"], [2000, "2 TB+"]] as any} />
          </div>
          {err && <div className="mt-6"><Notice kind="error">{err}</Notice></div>}
          <div className="mt-8 flex flex-wrap gap-3">
            <button className="btn-ghost" onClick={() => setStep(2)}>Back</button>
            <button className="btn-primary" disabled={busy} onClick={generate}>{busy ? "Generating…" : "Generate My PC Build"}</button>
          </div>
        </section>
      )}
    </div>
  );
}
