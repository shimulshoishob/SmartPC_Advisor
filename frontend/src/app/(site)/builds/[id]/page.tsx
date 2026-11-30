"use client";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, API, post, store } from "@/lib/api";
import { bdt, CATEGORY_LABEL, fmtDate, ORDER, spec } from "@/lib/format";
import { CompatBadge, ErrorState, Notice, PriceLine, ScoreBar, Skeleton } from "@/components/ui";
import { PartThumb } from "@/components/PartThumb";
import { useApi } from "@/lib/useApi";
import { writeSelection } from "@/lib/builder";

const Delta = ({ v, money, unit = "", invert }: { v: number; money?: boolean; unit?: string; invert?: boolean }) => {
  if (Math.abs(v) < 0.005) return <span className="text-muted">no change</span>;
  const good = invert ? v < 0 : v > 0;
  return <span className={good ? "text-ok" : "text-bad"}>{v > 0 ? "+" : "−"}{money ? bdt(Math.abs(v)) : Math.abs(v).toFixed(1)}{unit}</span>;
};

export default function BuildPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { data: b, error: loadError, reload } = useApi<any>(`/api/builds/${id}`);
  const { data: catalog } = useApi<any>("/api/components?page_size=500");
  const [err, setErr] = useState("");
  const [picker, setPicker] = useState<{ cat: string; list: any[] } | null>(null);
  const [swap, setSwap] = useState<any>(null);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => { setSaved(store.saved().includes(id)); }, [id]);

  async function openPicker(cat: string) {
    try { const cur = b.components[cat]; const list = await api(`/api/components/${cur.id}/alternatives`); setPicker({ cat, list }); setSwap(null); setTimeout(() => document.getElementById("picker")?.scrollIntoView({ behavior: "smooth", block: "center" }), 60); } catch (e: any) { setErr(e.message); }
  }
  async function doSwap(cid: number) {
    try { const r = await post(`/api/builds/${id}/swap`, { category: picker!.cat, component_id: cid }); setSwap(r); setPicker(null); setTimeout(() => document.getElementById("swap-result")?.scrollIntoView({ behavior: "smooth", block: "center" }), 60); } catch (e: any) { setErr(e.message); }
  }

  if (loadError) return <div className="py-20"><ErrorState message={loadError} onRetry={reload} /></div>;
  if (!b || b.id !== id) return <div className="space-y-4 py-12"><Skeleton className="h-12 w-1/2" /><Skeleton className="h-64" /></div>;
  const stale = Object.values<any>(b.components).some((c) => c.price_recorded_at && Date.now() - new Date(c.price_recorded_at).getTime() > 30 * 86400000);
  const demo = Object.values<any>(b.components).some((c) => c.price_is_demo);
  const missing = b.compatibility.findings.filter((f: any) => f.status !== "ok");

  return (
    <div className="py-12">
      <div className="text-sm font-medium text-accent">{b.label || "Custom build"}</div>
      <h1 className="h2 mt-1">{b.name}</h1>
      <p className="meta mt-1">Snapshot created {fmtDate(b.created_at)} · formula {b.formula_version} · this page never changes after creation</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-4">
        <div className="card"><div className="meta">Total</div><div className="gradient-text text-2xl font-semibold tabular-nums">{bdt(b.total_price)}</div></div>
        <div className="card"><div className="meta">Remaining of {bdt(b.requirement.budget)}</div><div className="text-2xl font-semibold tabular-nums">{bdt(b.remaining_budget)}</div></div>
        <div className="card"><div className="meta">Estimated power</div><div className="text-2xl font-semibold">{b.power.estimated_peak_w} W</div></div>
        <div className="card"><div className="meta">Compatibility</div><div className="mt-2"><CompatBadge status={b.compatibility.status} /></div></div>
      </div>
      {(stale || demo) && <div className="mt-4"><Notice kind="warn">{demo ? "These prices are demo placeholders, not retailer prices. " : ""}{stale ? "Some prices were recorded more than 30 days ago and may be outdated." : ""}</Notice></div>}

      <section className="mt-10" id="customize">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-2xl font-semibold">Components</h2>
          <div className="flex flex-wrap gap-3 text-sm">
            <Link className="btn-ghost !py-1.5" href={writeSelection(Object.fromEntries(Object.entries<any>(b.components).map(([k, v]) => [k, v.id])))}>Open in Builder</Link>
            <button className="btn-ghost !py-1.5" onClick={() => setSaved(store.toggleSaved(id).includes(id))}>{saved ? "✓ Saved" : "Save Build"}</button>
            <button className="btn-ghost !py-1.5" onClick={() => { store.toggleCompare(id); router.push(`/compare?ids=${store.compare().join(",")}`); }}>Compare</button>
            <a className="btn-ghost !py-1.5" href={`${API}/api/builds/${id}/pdf`}>Export PDF</a>
            <button className="btn-ghost !py-1.5" onClick={async () => { try { await navigator.clipboard.writeText(location.href); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { prompt("Copy link", location.href); } }}>{copied ? "Link copied" : "Share Build"}</button>
          </div>
        </div>
        {err && <div className="mt-3"><Notice kind="error">{err}</Notice></div>}

        {swap && (
          <div id="swap-result" className="card mt-4 border-accent" role="status">
            <h3 className="font-semibold">If you make this change</h3>
            <p className="mt-1 text-sm text-muted">Replacing with <b className="text-ink">{swap.build.components[Object.keys(swap.build.components).find((k) => swap.build.components[k].id !== b.components[k]?.id) || "cpu"]?.name}</b></p>
            <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-5">
              <div><dt className="meta">Price</dt><dd><Delta v={swap.diff.total_price} money invert /></dd></div>
              <div><dt className="meta">Power</dt><dd><Delta v={swap.diff.power_w} unit=" W" invert /></dd></div>
              <div><dt className="meta">Overall score</dt><dd><Delta v={swap.diff.scores.overall} /></dd></div>
              <div><dt className="meta">Upgrade potential</dt><dd><Delta v={swap.diff.scores.upgrade} /></dd></div>
              <div><dt className="meta">Compatibility</dt><dd><CompatBadge status={swap.diff.compatibility.after} /></dd></div>
            </dl>
            {swap.warning && <div className="mt-3"><Notice kind="warn">{swap.warning}</Notice></div>}
            {swap.diff.compatibility.after === "incompatible" && <div className="mt-3"><Notice kind="error">This combination has a known conflict:  {swap.build.compatibility.findings.filter((f: any) => f.status === "incompatible").map((f: any) => f.message).join(" ")}</Notice></div>}
            <div className="mt-4 flex gap-3">
              <button className="btn-primary !py-2" onClick={() => router.push(`/builds/${swap.build.id}`)}>Keep this change</button>
              <button className="btn-ghost !py-2" onClick={() => setSwap(null)}>Undo</button>
            </div>
          </div>
        )}

        <div className="mt-4 divide-y divide-line rounded-xl2 border border-line">
          {ORDER.filter((c) => b.components[c]).map((cat) => {
            const c = b.components[cat];
            return (
              <div key={cat} className="p-5">
                <div className="flex flex-wrap items-start gap-4">
                  <PartThumb category={cat} brand={c.brand} part={catalog?.items.find((p: any) => p.id === c.id)} />
                  <div className="min-w-0 flex-1">
                    <div className="meta">{CATEGORY_LABEL[cat]}</div>
                    <Link href={`/components/${c.id}`} className="text-lg font-semibold hover:text-accent">{c.name}</Link>
                    <div className="meta">{c.brand}</div>
                  </div>
                  <div className="ml-auto text-right"><div className="text-lg font-semibold tabular-nums">{bdt(c.price)}</div><button className="text-sm text-accent" onClick={() => openPicker(cat)}>Replace</button></div>
                </div>
                <PriceLine recorded={fmtDate(c.price_recorded_at)} source={c.price_source} demo={c.price_is_demo} />
                <p className="mt-2 text-sm text-muted">{Object.entries(c.specs).slice(0, 5).map(([k, v]) => spec(k, v).join(": ")).join(" · ")}</p>
                <details className="mt-2"><summary className="cursor-pointer text-sm text-accent">Why this component?</summary><p className="mt-2 text-sm">{c.why}</p></details>
              </div>
            );
          })}
          {b.stock_cooler && <div className="p-5 text-sm text-muted">CPU Cooler: the selected CPU includes a boxed cooler, so no separate cooler was added.</div>}
        </div>

        {picker && (
          <div id="picker" className="card mt-4">
            <div className="flex items-center justify-between"><h3 className="font-semibold">Replace {CATEGORY_LABEL[picker.cat]}</h3><button className="text-sm text-muted" onClick={() => setPicker(null)}>Close</button></div>
            <ul className="mt-3 max-h-80 divide-y divide-line overflow-auto">
              {picker.list.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span>{a.name}<span className="meta block">{Object.entries(a.specs).slice(0, 3).map(([k, v]) => spec(k, v).join(": ")).join(" · ")}</span></span>
                  <span className="flex items-center gap-3"><span className="tabular-nums">{bdt(a.price)}</span><button className="btn-ghost !px-3 !py-1 text-sm" onClick={() => doSwap(a.id)}>Preview</button></span>
                </li>
              ))}
              {!picker.list.length && <li className="py-3 text-muted">No other priced components in this category.</li>}
            </ul>
          </div>
        )}
      </section>

      <section className="mt-12 grid gap-6 lg:grid-cols-2">
        <div className="card">
          <h2 className="text-xl font-semibold">Compatibility</h2>
          <p className="mt-1 text-sm text-muted">{b.compatibility.status === "compatible" ? "Every rule was evaluated and passed." : "Not every rule could be confirmed. Items below need attention."}</p>
          {missing.length > 0 && <ul className="mt-3 space-y-2 text-sm">{missing.map((f: any, i: number) => <li key={i}><span className={f.status === "incompatible" ? "text-bad" : f.status === "warning" ? "text-warn" : "text-muted"}>● {f.status}</span> — {f.message}</li>)}</ul>}
          <details className="mt-3"><summary className="cursor-pointer text-sm text-accent">All checks ({b.compatibility.findings.length})</summary>
            <ul className="mt-2 space-y-1 text-sm text-muted">{b.compatibility.findings.map((f: any, i: number) => <li key={i}>{f.status === "ok" ? "✓" : "•"} {f.message}</li>)}</ul></details>
        </div>
        <div className="card">
          <h2 className="text-xl font-semibold">Score breakdown</h2>
          <div className="mt-4 space-y-3">
            <ScoreBar label="Workload suitability (45%)" value={b.scores.workload} /><ScoreBar label="Value for money (30%)" value={b.scores.value} />
            <ScoreBar label="Budget utilisation (15%)" value={b.scores.budget} /><ScoreBar label="Upgrade potential (10%)" value={b.scores.upgrade} />
          </div>
          <p className="mt-3 text-sm">Overall: <b>{Math.round(b.scores.overall)}/100</b></p>
          <p className="meta mt-1">Performance indices are spec-based estimates, not benchmark results. Weights shown are the project defaults; this build used weights v{b.weights_version ?? "default"}.</p>
        </div>
        <div className="card">
          <h2 className="text-xl font-semibold">Power (estimate)</h2>
          <p className="mt-2 text-sm">Estimated peak <b>{b.power.estimated_peak_w} W</b> · recommended PSU <b>{b.power.recommended_psu_w} W</b> or more.</p>
          <p className="mt-1 text-sm text-muted">CPU {b.power.parts_w.cpu} W + GPU {b.power.parts_w.gpu} W + other {b.power.parts_w.other} W.</p>
          {b.power.incomplete && <div className="mt-2"><Notice kind="warn">Some power data is missing: {b.power.unknown_inputs.join(", ")}.</Notice></div>}
          <p className="meta mt-2">{b.power.methodology}</p>
        </div>
        <div className="card">
          <h2 className="text-xl font-semibold">Upgrade potential</h2>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted">{b.upgrade_notes.map((n: string, i: number) => <li key={i}>{n}</li>)}</ul>
          <p className="meta mt-2">Only documented specifications are counted.</p>
        </div>
      </section>
    </div>
  );
}
