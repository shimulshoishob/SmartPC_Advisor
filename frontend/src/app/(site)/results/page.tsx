"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { API, store } from "@/lib/api";
import { bdt, CATEGORY_LABEL } from "@/lib/format";
import { CompatBadge, Notice, Skeleton } from "@/components/ui";
import { Icon } from "@/components/Icon";

export default function Results() {
  const router = useRouter();
  const [res, setRes] = useState<any>(null);
  const [saved, setSaved] = useState<string[]>([]);
  const [cmp, setCmp] = useState<string[]>([]);
  const [copied, setCopied] = useState("");

  useEffect(() => {
    try { const r = sessionStorage.getItem("spa:last"); if (r) setRes(JSON.parse(r)); else router.replace("/build"); } catch { router.replace("/build"); }
    setSaved(store.saved()); setCmp(store.compare());
  }, [router]);

  if (!res) return <div className="grid gap-4 py-8 lg:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-[32rem]" />)}</div>;
  const req = res.requirement;
  const share = async (id: string) => {
    const url = `${location.origin}/builds/${id}`;
    try { await navigator.clipboard.writeText(url); setCopied(id); setTimeout(() => setCopied(""), 2000); } catch { prompt("Copy this link", url); }
  };

  return (
    <div className="py-6 sm:py-8">
      <h1 className="text-center text-2xl font-semibold tracking-tight sm:text-3xl">Your recommended builds</h1>
      <p className="mt-2 text-center text-muted">{bdt(req.budget)} budget · {req.primary}{req.secondary ? ` + ${req.secondary}` : ""} · scoring formula {res.formula_version}</p>
      {res.note && <div className="mt-4"><Notice>{res.note}</Notice></div>}

      {res.diagnosis && (
        <div className="mt-5 card">
          <h2 className="h3">We can’t build that within {bdt(req.budget)}</h2>
          <p className="mt-2 text-muted">{res.diagnosis.message}</p>
          {res.diagnosis.minimum_budget && <p className="mt-2">Shortfall: <b>{bdt(res.diagnosis.shortfall)}</b></p>}
          {res.diagnosis.most_expensive && (
            <div className="mt-4"><div className="text-sm font-medium">Where the money goes in the cheapest valid build</div>
              <ul className="mt-1 text-sm text-muted">{res.diagnosis.most_expensive.map((c: any) => <li key={c.category}>{CATEGORY_LABEL[c.category]}: {c.name} — {bdt(c.price)}</li>)}</ul></div>
          )}
          <p className="mt-4 text-sm">{res.diagnosis.suggestion}</p>
          <div className="mt-5 flex gap-3"><Link href="/build" className="btn-primary">Change my budget</Link></div>
        </div>
      )}

      <div className="stagger mt-8 grid items-start gap-6 lg:grid-cols-3">
        {res.builds.map((b: any, i: number) => {
          const rings = ([["Workload fit", b.scores.workload, "#ff375f"], ["Value", b.scores.value, "#c4f23d"], ["Budget use", b.scores.budget, "#30d5f0"], ["Upgrade potential", b.scores.upgrade, "#a78bfa"]] as [string, number, string][]);
          const demo = Object.values<any>(b.components).some((c) => c.price_is_demo);
          return (
          <article key={b.id} className={`mx-auto w-full max-w-md rounded-[40px] bg-black p-2 shadow-[0_30px_70px_-25px_rgb(0_0_0/.6)] ring-1 ring-white/15 transition duration-300 hover:-translate-y-1 ${i === 0 ? "outline outline-2 outline-offset-4 outline-[rgb(var(--c-accent))]" : ""}`}>
            <div className="flex flex-col rounded-[32px] bg-black px-4 pb-4 pt-5 text-white">
              <div className="px-1">
                <div className="inline-block rounded-full bg-white/10 px-3 py-1 font-mono text-xs uppercase tracking-[.18em] text-sky-300">{b.label}</div>
                <h2 className="mt-3 text-xl font-semibold leading-snug">{b.components.cpu.name}{b.components.gpu ? ` + ${b.components.gpu.name.replace(/ \(reference spec\)/, "")}` : ""}</h2>
              </div>

              <div className="mt-4 rounded-2xl bg-[#1c1c1e] p-4">
                <div className="text-sm font-semibold">Scores</div>
                <div className="mt-2 flex items-center gap-4">
                  <svg viewBox="0 0 120 120" className="h-32 w-32 shrink-0 -rotate-90" role="img" aria-label={rings.map(([l, v]) => `${l} ${Math.round(v)} of 100`).join(", ")}>
                    {rings.map(([l, v, c], k) => { const r = 52 - k * 11, len = 2 * Math.PI * r; return (
                      <g key={l}>
                        <circle cx="60" cy="60" r={r} fill="none" stroke={c} strokeOpacity=".2" strokeWidth="9" />
                        <circle cx="60" cy="60" r={r} fill="none" stroke={c} strokeWidth="9" strokeLinecap="round" className="ring-arc" strokeDasharray={len}
                          style={{ ["--len" as any]: len, strokeDashoffset: len * (1 - Math.max(.02, Math.min(100, v)) / 100), animationDelay: `${k * .12}s` }} />
                      </g>); })}
                  </svg>
                  <dl className="min-w-0 flex-1 space-y-1.5">
                    {rings.map(([l, v, c]) => <div key={l} title={l === "Workload fit" ? "How well CPU, GPU, RAM and storage suit your main purpose" : undefined}><dt className="text-[13px] text-white/90">{l}</dt><dd className="text-[17px] font-semibold leading-tight tabular-nums" style={{ color: c }}>{Math.round(v)}<span className="text-xs font-medium">/100</span></dd></div>)}
                  </dl>
                </div>
              </div>

              <div className="mt-2 grid grid-cols-2 gap-2">
                <div className="rounded-2xl bg-[#1c1c1e] p-4">
                  <div className="text-sm font-semibold">Total</div>
                  <div className="mt-1 text-2xl font-semibold tabular-nums text-violet-300">{bdt(b.total_price)}</div>
                  <div className="text-xs text-white/60">{bdt(b.remaining_budget)} remaining</div>
                </div>
                <div className="rounded-2xl bg-[#1c1c1e] p-4">
                  <div className="text-sm font-semibold">Power</div>
                  <dl className="mt-1 text-sm"><div className="text-white/60">Est. power</div><dd className="font-semibold tabular-nums">{b.power.estimated_peak_w} W</dd>
                    <div className="mt-1 text-white/60">Recommended PSU</div><dd className="font-semibold tabular-nums">{b.power.recommended_psu_w} W+</dd></dl>
                </div>
              </div>

              <div className="mt-2 rounded-2xl bg-[#1c1c1e] p-4">
                <div className="inline-block rounded-md bg-card text-ink"><CompatBadge status={b.compatibility.status} /></div>
                <p className="mt-3 text-[14px] leading-relaxed text-white/75">{b.summary}</p>
                <p className="mt-2 text-xs text-white/50">{demo ? "Demo placeholder prices. " : ""}Prices recorded {Object.values<any>(b.components).map((c) => c.price_recorded_at).filter(Boolean).sort()[0]?.slice(0, 10)}.</p>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <Link href={`/builds/${b.id}`} className="flex-1 rounded-full bg-white px-4 py-2 text-center text-[15px] font-medium text-black transition hover:bg-white/90">View full build</Link>
                <Link href={`/builds/${b.id}#customize`} className="rounded-full border border-white/35 px-4 py-2 text-[15px] transition hover:bg-white/10">Customize</Link>
              </div>
              <div className="mt-3 flex flex-wrap justify-between gap-x-3 gap-y-1.5 rounded-2xl bg-[#1c1c1e] px-4 py-3 text-[14px] text-sky-300">
                <button aria-pressed={cmp.includes(b.id)} onClick={() => setCmp(store.toggleCompare(b.id))}><span className="inline-flex items-center gap-1">{cmp.includes(b.id) && <Icon name="check" className="h-4 w-4" />}{cmp.includes(b.id) ? "In compare" : "Compare"}</span></button>
                <button aria-pressed={saved.includes(b.id)} onClick={() => setSaved(store.toggleSaved(b.id))}><span className="inline-flex items-center gap-1">{saved.includes(b.id) && <Icon name="check" className="h-4 w-4" />}{saved.includes(b.id) ? "Saved" : "Save"}</span></button>
                <a href={`${API}/api/builds/${b.id}/pdf`}>Export PDF</a>
                <button onClick={() => share(b.id)}>{copied === b.id ? "Link copied" : "Share"}</button>
              </div>
            </div>
          </article>
        ); })}
      </div>
      {cmp.length >= 2 && <div className="mt-6 text-center"><Link className="btn-primary" href={`/compare?ids=${cmp.join(",")}`}>Compare {cmp.length} builds</Link></div>}
      <p className="meta mt-6">Saved builds stay in this browser. Shared links open a permanent snapshot.</p>
    </div>
  );
}
