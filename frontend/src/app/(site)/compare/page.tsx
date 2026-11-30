"use client";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { post, store } from "@/lib/api";
import { bdt, CATEGORY_LABEL, ORDER } from "@/lib/format";
import { CompatBadge, Notice, Skeleton } from "@/components/ui";

function Compare() {
  const sp = useSearchParams();
  const [ids, setIds] = useState<string[]>([]);
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState("");
  useEffect(() => { const q = sp.get("ids"); setIds((q ? q.split(",") : store.compare()).filter(Boolean).slice(0, 3)); }, [sp]);
  useEffect(() => { if (ids.length >= 2) post("/api/builds/compare", { build_ids: ids }).then(setData).catch((e) => setErr(e.message)); }, [ids]);

  if (ids.length < 2) return (
    <div className="mx-auto max-w-lg py-24 text-center"><h1 className="h2">Compare builds</h1>
      <p className="mt-3 text-muted">Pick two or three builds on the results page using “Compare”, then come back here.</p><Link href="/build" className="btn-primary mt-6">Build My PC</Link></div>);
  if (err) return <div className="py-16"><Notice kind="error">{err}</Notice></div>;
  if (!data) return <Skeleton className="mt-12 h-96" />;
  const B = data.builds, best = data.best;
  const row = (label: string, f: (b: any) => React.ReactNode, hi?: string) => (
    <tr key={label} className="border-t border-line"><th scope="row" className="py-3 pr-4 text-left text-sm font-normal text-muted">{label}</th>
      {B.map((b: any) => <td key={b.id} className={`py-3 pr-4 text-sm ${hi && best[hi] === b.id ? "font-semibold text-ok" : ""}`}>{f(b)}{hi && best[hi] === b.id ? " ✓" : ""}</td>)}</tr>);
  return (
    <div className="py-12">
      <h1 className="h2">Compare builds</h1>
      <p className="meta mt-1">✓ marks the best value in a row. Differences below a trivial margin are not highlighted.</p>
      <div className="card mt-6 overflow-x-auto">
        <table className="w-full min-w-[640px]">
          <thead><tr><th className="w-40" />{B.map((b: any) => <th key={b.id} scope="col" className="pb-3 pr-4 text-left"><div className="text-xs font-medium text-accent">{b.label || "Custom"}</div><Link href={`/builds/${b.id}`} className="underline">View build</Link></th>)}</tr></thead>
          <tbody>
            {row("Total price", (b) => bdt(b.total_price), "lowest_price")}
            {row("Compatibility", (b) => <CompatBadge status={b.compatibility.status} />)}
            {row("Workload suitability", (b) => `${Math.round(b.scores.workload)}/100`, "workload")}
            {row("Value for money", (b) => `${Math.round(b.scores.value)}/100`, "value")}
            {row("Budget utilisation", (b) => `${Math.round(b.scores.budget)}/100`, "budget")}
            {row("Upgrade potential", (b) => `${Math.round(b.scores.upgrade)}/100`, "upgrade")}
            {row("Overall score", (b) => `${Math.round(b.scores.overall)}/100`, "overall")}
            {row("Estimated power", (b) => `${b.power.estimated_peak_w} W`, "lowest_power")}
            {row("CPU performance index", (b) => Math.round(b.workload_parts.cpu_mt))}
            {row("GPU performance index", (b) => Math.round(b.workload_parts.gpu))}
            {ORDER.filter((c) => B.some((b: any) => b.components[c])).map((c) => row(CATEGORY_LABEL[c], (b) => b.components[c]?.name ?? "—"))}
          </tbody>
        </table>
      </div>
      <p className="meta mt-4">Performance indices are spec-based estimates, not benchmarks.</p>
    </div>
  );
}
export default function Page() { return <Suspense fallback={<Skeleton className="mt-12 h-96" />}><Compare /></Suspense>; }
