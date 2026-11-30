"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { API, store } from "@/lib/api";
import { bdt, CATEGORY_LABEL } from "@/lib/format";
import { CompatBadge, Notice, ScoreBar, Skeleton } from "@/components/ui";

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

  if (!res) return <div className="grid gap-5 py-12 lg:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-[32rem]" />)}</div>;
  const req = res.requirement;
  const share = async (id: string) => {
    const url = `${location.origin}/builds/${id}`;
    try { await navigator.clipboard.writeText(url); setCopied(id); setTimeout(() => setCopied(""), 2000); } catch { prompt("Copy this link", url); }
  };

  return (
    <div className="py-12">
      <h1 className="h2">Your <span className="gradient-text">recommended builds</span></h1>
      <p className="mt-2 text-muted">{bdt(req.budget)} budget · {req.primary}{req.secondary ? ` + ${req.secondary}` : ""} · scoring formula {res.formula_version}</p>
      {res.note && <div className="mt-4"><Notice>{res.note}</Notice></div>}

      {res.diagnosis && (
        <div className="mt-8 card">
          <h2 className="text-xl font-semibold">We can’t build that within {bdt(req.budget)}</h2>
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

      <div className="mt-8 grid gap-5 lg:grid-cols-3">
        {res.builds.map((b: any, i: number) => (
          <article key={b.id} className={`card card-hover flex flex-col border-t-4 ${i === 0 ? "!border-t-accent ring-2 ring-accent/25" : "!border-t-accent2/50"}`}>
            <div className="eyebrow self-start !text-xs">{b.label}</div>
            <h2 className="mt-1 text-lg font-semibold">{b.components.cpu.name}{b.components.gpu ? ` + ${b.components.gpu.name.replace(/ \(reference spec\)/, "")}` : ""}</h2>
            <div className="mt-4 text-3xl font-semibold tabular-nums">{bdt(b.total_price)}</div>
            <div className="meta">{bdt(b.remaining_budget)} remaining</div>
            <div className="mt-3"><CompatBadge status={b.compatibility.status} /></div>
            <p className="mt-4 text-sm text-muted">{b.summary}</p>
            <div className="mt-4 space-y-3">
              <ScoreBar label="Workload fit" value={b.scores.workload} hint="How well CPU, GPU, RAM and storage suit your main purpose" />
              <ScoreBar label="Value" value={b.scores.value} />
              <ScoreBar label="Budget use" value={b.scores.budget} />
              <ScoreBar label="Upgrade potential" value={b.scores.upgrade} />
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
              <div><dt className="meta">Estimated power</dt><dd>{b.power.estimated_peak_w} W</dd></div>
              <div><dt className="meta">Recommended PSU</dt><dd>{b.power.recommended_psu_w} W+</dd></div>
            </dl>
            <p className="meta mt-3">{Object.values<any>(b.components).some((c) => c.price_is_demo) ? "Demo placeholder prices. " : ""}Prices recorded {Object.values<any>(b.components).map((c) => c.price_recorded_at).filter(Boolean).sort()[0]?.slice(0, 10)}.</p>
            <div className="mt-auto flex flex-wrap gap-2 pt-5">
              <Link href={`/builds/${b.id}`} className="btn-primary !px-4 !py-2 text-sm">View Full Build</Link>
              <Link href={`/builds/${b.id}#customize`} className="btn-ghost !px-4 !py-2 text-sm">Customize Build</Link>
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
              <button className="text-accent" aria-pressed={cmp.includes(b.id)} onClick={() => setCmp(store.toggleCompare(b.id))}>{cmp.includes(b.id) ? "✓ In compare" : "Compare"}</button>
              <button className="text-accent" aria-pressed={saved.includes(b.id)} onClick={() => setSaved(store.toggleSaved(b.id))}>{saved.includes(b.id) ? "✓ Saved" : "Save Build"}</button>
              <a className="text-accent" href={`${API}/api/builds/${b.id}/pdf`}>Export PDF</a>
              <button className="text-accent" onClick={() => share(b.id)}>{copied === b.id ? "Link copied" : "Share Build"}</button>
            </div>
          </article>
        ))}
      </div>
      {cmp.length >= 2 && <div className="mt-8 text-center"><Link className="btn-primary" href={`/compare?ids=${cmp.join(",")}`}>Compare {cmp.length} builds</Link></div>}
      <p className="meta mt-8">Saved builds are stored in this browser only. Shared links show a permanent snapshot of the build as it was generated.</p>
    </div>
  );
}
