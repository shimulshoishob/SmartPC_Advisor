"use client";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, API, post, store } from "@/lib/api";
import { bdt, CATEGORY_LABEL, fmtDate, ORDER, spec } from "@/lib/format";
import { CompatBadge, ErrorState, Notice, PriceLine, ScoreBar, Skeleton } from "@/components/ui";
import { PartThumb } from "@/components/PartThumb";
import { HardwareIcon } from "@/components/HardwareIcon";
import { Icon } from "@/components/Icon";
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
    <div className="py-8 sm:py-10">
      <header className="flex items-center justify-center gap-4 sm:gap-5">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-accent text-on-accent shadow-glow sm:h-16 sm:w-16"><HardwareIcon name="cpu" className="h-7 w-7 sm:h-8 sm:w-8" strokeWidth={1.6} /></span>
        <div className="min-w-0">
          <div className="eyebrow">{b.label || "Custom build"}</div>
          <h1 className="mt-1.5 text-xl font-semibold leading-tight tracking-tight sm:whitespace-nowrap sm:text-2xl lg:text-3xl">{b.name}</h1>
          <p className="meta mt-1">Snapshot created {fmtDate(b.created_at)} · formula {b.formula_version} · never changes after creation</p>
        </div>
      </header>

      <nav aria-label="Jump to part" className="mx-auto mt-8 flex max-w-4xl flex-wrap justify-center gap-x-3 gap-y-4">
        {ORDER.filter((c) => b.components[c]).map((cat) => (
          <a key={cat} href={`#part-${cat}`} className="group flex w-28 flex-col items-center gap-2 rounded-xl px-2 py-1 text-ink transition hover:text-accent">
            <HardwareIcon name={cat} className="h-11 w-11 transition-transform duration-200 group-hover:scale-110" strokeWidth={1.5} />
            <span className="text-[15px] group-hover:underline">{CATEGORY_LABEL[cat]}</span>
          </a>
        ))}
      </nav>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {([
          ["Total", bdt(b.total_price), "wallet", "#0071e3", true],
          [`Left of ${bdt(b.requirement.budget)}`, bdt(b.remaining_budget), "check", "#34c759", false],
          ["Est. power", `${b.power.estimated_peak_w} W`, "bolt", "#ff9500", false],
        ] as [string, string, any, string, boolean][]).map(([l, v, ic, col, acc]) => (
          <div key={l} className="flex flex-col items-center rounded-3xl bg-surface/80 px-4 py-6 text-center shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift">
            <span style={{ color: col }}><Icon name={ic} className="h-10 w-10" /></span>
            <div className={`mt-3 text-3xl font-semibold tabular-nums ${acc ? "text-accent" : ""}`}>{v}</div>
            <div className="mt-1 text-[15px] text-muted">{l}</div>
          </div>
        ))}
        <div className="flex flex-col items-center rounded-3xl bg-surface/80 px-4 py-6 text-center shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift">
          <span style={{ color: b.compatibility.status === "compatible" ? "#34c759" : "#ff9500" }}><Icon name={b.compatibility.status === "compatible" ? "check" : "alert"} className="h-10 w-10" /></span>
          <div className="mt-4"><CompatBadge status={b.compatibility.status} /></div>
          <div className="mt-2 text-[15px] text-muted">Compatibility</div>
        </div>
      </div>
      {(stale || demo) && <div className="mt-4"><Notice kind="warn">{demo ? "These prices are demo placeholders, not retailer prices. " : ""}{stale ? "Some prices were recorded more than 30 days ago and may be outdated." : ""}</Notice></div>}

      <section className="mt-12" id="customize">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-2xl font-semibold tracking-tight">Components</h2>
          <div className="flex flex-wrap gap-2 text-[15px]">
            <Link className="btn-pill-line !px-4 !py-1.5 !text-[15px]" href={writeSelection(Object.fromEntries(Object.entries<any>(b.components).map(([k, v]) => [k, v.id])))}>Open in Builder</Link>
            <button className="btn-pill-line !px-4 !py-1.5 !text-[15px]" onClick={() => setSaved(store.toggleSaved(id).includes(id))}>{saved && <Icon name="check" className="h-4 w-4" />}{saved ? "Saved" : "Save build"}</button>
            <button className="btn-pill-line !px-4 !py-1.5 !text-[15px]" onClick={() => { store.toggleCompare(id); router.push(`/compare?ids=${store.compare().join(",")}`); }}>Compare</button>
            <a className="btn-pill-line !px-4 !py-1.5 !text-[15px]" href={`${API}/api/builds/${id}/pdf`}>Export PDF</a>
            <button className="btn-pill-line !px-4 !py-1.5 !text-[15px]" onClick={async () => { try { await navigator.clipboard.writeText(location.href); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { prompt("Copy link", location.href); } }}>{copied ? "Link copied" : "Share Build"}</button>
          </div>
        </div>
        {err && <div className="mt-3"><Notice kind="error">{err}</Notice></div>}

        {swap && (
          <div id="swap-result" className="mt-4 rounded-3xl bg-surface/80 p-6 ring-2 ring-accent" role="status">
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

        <div className="mt-4 space-y-3 rounded-3xl bg-surface/80 p-3 sm:p-4">
          {ORDER.filter((c) => b.components[c]).map((cat) => {
            const c = b.components[cat];
            return (
              <div key={cat} id={`part-${cat}`} className="scroll-mt-24 rounded-2xl bg-card p-4 shadow-soft transition hover:shadow-lift sm:p-5">
                <div className="flex flex-wrap items-start gap-4">
                  <PartThumb category={cat} brand={c.brand} part={catalog?.items.find((p: any) => p.id === c.id)} />
                  <div className="min-w-0 flex-1">
                    <div className="label flex items-center gap-1.5 !text-xs"><HardwareIcon name={cat} className="h-4 w-4" />{CATEGORY_LABEL[cat]}</div>
                    <Link href={`/components/${c.id}`} className="mt-0.5 block text-lg font-semibold hover:text-accent">{c.name}</Link>
                    <div className="meta">{c.brand}</div>
                  </div>
                  <div className="ml-auto text-right"><div className="text-lg font-semibold tabular-nums">{bdt(c.price)}</div><button className="inline-flex items-center gap-1 text-[15px] font-medium text-accent hover:underline" onClick={() => openPicker(cat)}><Icon name="swap" className="h-4 w-4" />Replace</button></div>
                </div>
                <PriceLine recorded={fmtDate(c.price_recorded_at)} source={c.price_source} demo={c.price_is_demo} />
                <p className="mt-2 text-[15px] text-muted">{Object.entries(c.specs).slice(0, 5).map(([k, v]) => spec(k, v).join(": ")).join(" · ")}</p>
                <details className="mt-2"><summary className="cursor-pointer text-[15px] text-accent">Why this component?</summary><p className="mt-2 text-[15px]">{c.why}</p></details>
              </div>
            );
          })}
          {b.stock_cooler && <div className="p-5 text-sm text-muted">CPU Cooler: the selected CPU includes a boxed cooler, so no separate cooler was added.</div>}
        </div>

        {picker && (
          <div id="picker" className="mt-4 rounded-3xl bg-surface/80 p-6">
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

      <section className="mt-10 grid gap-4 lg:grid-cols-2">
        <div className="rounded-3xl bg-surface/80 p-6">
          <h2 className="text-2xl font-semibold tracking-tight">Compatibility</h2>
          <p className="mt-1 text-sm text-muted">{b.compatibility.status === "compatible" ? "Every rule was evaluated and passed." : "Not every rule could be confirmed. Items below need attention."}</p>
          {missing.length > 0 && <ul className="mt-3 space-y-2 text-sm">{missing.map((f: any, i: number) => <li key={i}><span className={f.status === "incompatible" ? "text-bad" : f.status === "warning" ? "text-warn" : "text-muted"}>{f.status}</span> — {f.message}</li>)}</ul>}
          <details className="mt-3"><summary className="cursor-pointer text-sm text-accent">All checks ({b.compatibility.findings.length})</summary>
            <ul className="mt-2 space-y-1 text-sm text-muted">{b.compatibility.findings.map((f: any, i: number) => <li key={i}><span className="inline-flex items-start gap-1.5"><Icon name={f.status === "ok" ? "check" : "info"} className="mt-0.5 h-4 w-4 shrink-0" />{f.message}</span></li>)}</ul></details>
        </div>
        <div className="rounded-3xl bg-surface/80 p-6">
          <h2 className="text-2xl font-semibold tracking-tight">Score breakdown</h2>
          <div className="mt-4 space-y-3">
            <ScoreBar label="Workload suitability (45%)" value={b.scores.workload} /><ScoreBar label="Value for money (30%)" value={b.scores.value} />
            <ScoreBar label="Budget utilisation (15%)" value={b.scores.budget} /><ScoreBar label="Upgrade potential (10%)" value={b.scores.upgrade} />
          </div>
          <p className="mt-3 text-sm">Overall: <b>{Math.round(b.scores.overall)}/100</b></p>
          <p className="meta mt-1">Performance indices are spec-based estimates, not benchmark results. Weights shown are the project defaults; this build used weights v{b.weights_version ?? "default"}.</p>
        </div>
        <div className="rounded-3xl bg-surface/80 p-6">
          <h2 className="text-2xl font-semibold tracking-tight">Power estimate</h2>
          <p className="mt-2 text-sm">Estimated peak <b>{b.power.estimated_peak_w} W</b> · recommended PSU <b>{b.power.recommended_psu_w} W</b> or more.</p>
          <p className="mt-1 text-sm text-muted">CPU {b.power.parts_w.cpu} W + GPU {b.power.parts_w.gpu} W + other {b.power.parts_w.other} W.</p>
          {b.power.incomplete && <div className="mt-2"><Notice kind="warn">Some power data is missing: {b.power.unknown_inputs.join(", ")}.</Notice></div>}
          <p className="meta mt-2">{b.power.methodology}</p>
        </div>
        <div className="rounded-3xl bg-surface/80 p-6">
          <h2 className="text-xl font-semibold">Upgrade potential</h2>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted">{b.upgrade_notes.map((n: string, i: number) => <li key={i}>{n}</li>)}</ul>
          <p className="meta mt-2">Only documented specifications are counted.</p>
        </div>
      </section>
    </div>
  );
}
