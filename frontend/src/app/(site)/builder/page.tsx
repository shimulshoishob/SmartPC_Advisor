"use client";
import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { readSelection, SLOTS, writeSelection, type Selection, type Slot } from "@/lib/builder";
import { bdt, CATEGORY_LABEL, WORKLOADS } from "@/lib/format";
import { useApi } from "@/lib/useApi";
import { useCheck } from "@/lib/useCheck";
import { CompatBadge, ErrorState, Notice, Skeleton } from "@/components/ui";
import { PartPicker } from "@/components/PartPicker";
import { PartThumb } from "@/components/PartThumb";

const plural: Record<string, string> = { cpu: "processors", cooler: "coolers", motherboard: "motherboards", ram: "memory", storage: "drives", gpu: "graphics cards", case: "cases", psu: "power supplies" };

function Builder() {
  const sp = useSearchParams();
  const selection = readSelection(sp);
  const budgetText = sp.get("budget") ?? "";
  const budget = Number(budgetText) > 0 ? Number(budgetText) : null;
  const purpose = WORKLOADS.some((w) => w.id === sp.get("purpose")) ? sp.get("purpose")! : "gaming";
  const catalog = useApi<any>("/api/components?limit=500");
  const [picking, setPicking] = useState<Slot | null>(null);
  const [advising, setAdvising] = useState(false);
  const [copied, setCopied] = useState(false);

  const go = (next: Selection, changes: { budget?: string; purpose?: string } = {}) =>
    window.history.replaceState(null, "", writeSelection(next, { budget: budgetText, purpose: sp.get("purpose") ?? "", ...changes }));
  const choose = (slot: Slot, id?: number) => { const next = { ...selection }; if (id) next[slot] = id; else delete next[slot]; go(next); };

  const byId = new Map<number, any>((catalog.data?.items ?? []).map((p: any) => [p.id, p]));
  const chosen = SLOTS.map((slot) => ({ slot, part: selection[slot] ? byId.get(selection[slot]!) : undefined }));
  // a shared link may name parts that no longer exist, or put one in the wrong slot
  const valid = chosen.filter((c) => c.part && c.part.category === c.slot);
  const ids = valid.map((c) => c.part.id as number);
  const stale = catalog.data ? Object.keys(selection).length - valid.length : 0;

  const check = useCheck<any>("/api/compatibility/check", ids.length ? { component_ids: ids } : null);
  const advice = useCheck<any>("/api/builder/advice", advising && ids.length ? { component_ids: ids, purpose, budget } : null);
  const total = valid.reduce((sum, c) => sum + (c.part.price ?? 0), 0);
  const findings: any[] = check.data?.compatibility.findings ?? [];
  const hasGpu = valid.some((c) => c.slot === "gpu");
  const needsGraphics = !hasGpu && findings.some((f) => f.code === "display_output" && f.status === "incompatible");
  const conflicts = findings.filter((f) => f.status === "incompatible" && !(f.code === "display_output" && !hasGpu));
  const warnings = findings.filter((f) => f.status === "warning");
  const unknown = findings.filter((f) => f.status === "unknown");

  const power = check.data?.power;
  const supply = valid.find((c) => c.slot === "psu")?.part.specs.watts as number | undefined;
  const peak: number = valid.some((c) => c.slot === "cpu" || c.slot === "gpu") ? power?.estimated_peak_w ?? 0 : 0;
  const scale = supply || power?.recommended_psu_w || 1;
  const load = Math.min(100, Math.round((peak / scale) * 100));
  const loadColor = supply && peak > supply ? "bg-bad" : supply && power && supply < power.recommended_psu_w ? "bg-warn" : "bg-ok";

  if (catalog.error) return <div className="py-20"><ErrorState message={catalog.error} onRetry={catalog.reload} /></div>;
  if (!catalog.data) return <div className="grid gap-6 py-12 lg:grid-cols-12"><Skeleton className="h-[36rem] lg:col-span-8" /><Skeleton className="h-80 lg:col-span-4" /></div>;

  const share = async () => {
    try { await navigator.clipboard.writeText(location.href); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { prompt("Copy this link", location.href); }
  };
  const processor = valid.find((c) => c.slot === "cpu")?.part;
  const needsCooler = !!processor && processor.specs.stock_cooler === false && !valid.some((c) => c.slot === "cooler");
  // a verdict is only given for a whole computer; graphics and cooler are optional when the processor covers them
  const missing = SLOTS.filter((slot) => !valid.some((c) => c.slot === slot)
    && !(slot === "gpu" && processor?.specs.igpu) && !(slot === "cooler" && processor?.specs.stock_cooler));
  const status = conflicts.length ? "incompatible" : check.data?.compatibility.status;

  return (
    <div className="py-10">
      <h1 className="h2">PC <span className="gradient-text">Builder</span></h1>
      <p className="mt-2 text-muted">Pick parts one by one. Every change is checked, and the address of this page saves your selection.</p>
      {stale > 0 && <div className="mt-4"><Notice kind="warn">{stale} part{stale > 1 ? "s" : ""} in this link could not be found and {stale > 1 ? "were" : "was"} left out.</Notice></div>}

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-12">
        <div className="min-w-0 space-y-3 lg:col-span-8">
          {conflicts.map((f) => (
            <div key={f.code + f.message} role="alert" className="rounded-xl border border-bad/30 bg-bad-soft px-4 py-3 text-sm text-bad">
              <p className="font-medium">{f.message}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {f.components.map((c: Slot) => <button key={c} type="button" className="btn-ghost !border-bad/30 !px-3 !py-1 text-sm" onClick={() => setPicking(c)}>View compatible {plural[c]}</button>)}
              </div>
            </div>
          ))}
          {needsGraphics && <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-warn-soft px-4 py-3 text-sm text-warn">
            <span>This processor has no built-in graphics, so a graphics card is required.</span>
            <button type="button" className="btn-ghost !px-3 !py-1 text-sm" onClick={() => setPicking("gpu")}>Choose a graphics card</button>
          </div>}

          {needsCooler && <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-warn-soft px-4 py-3 text-sm text-warn">
            <span>This processor comes without a cooler, so choose one.</span>
            <button type="button" className="btn-ghost !px-3 !py-1 text-sm" onClick={() => setPicking("cooler")}>View compatible coolers</button>
          </div>}

          <ol className="card divide-y divide-line !p-0">
            {chosen.map(({ slot, part }) => {
              const filled = part && part.category === slot ? part : null;
              const bad = conflicts.some((f) => f.components.includes(slot));
              return (
                <li key={slot} className={`flex flex-wrap items-center gap-3 p-4 ${bad ? "bg-bad-soft/60" : ""}`}>
                  <PartThumb category={slot} brand={filled?.brand ?? ""} part={filled ?? undefined} />
                  <div className="min-w-0 flex-1">
                    <div className="meta">{CATEGORY_LABEL[slot]}{bad && <span className="ml-1 font-medium text-bad">· conflict</span>}</div>
                    {filled ? <Link href={`/components/${filled.id}`} className="font-semibold hover:text-accent">{filled.name}</Link> : <div className="text-muted">Not selected</div>}
                  </div>
                  <div className="ml-auto flex items-center gap-3">
                    {filled && <span className="font-semibold tabular-nums">{filled.price != null ? bdt(filled.price) : "No price"}</span>}
                    <button type="button" className={`!px-4 !py-1.5 text-sm ${filled ? "btn-ghost" : "btn-primary"}`} onClick={() => setPicking(slot)} aria-label={`${filled ? "Change" : "Choose"} ${CATEGORY_LABEL[slot]}`}>{filled ? "Change" : "Choose"}</button>
                    {filled && <button type="button" className="text-sm text-muted hover:text-bad" onClick={() => choose(slot)} aria-label={`Remove ${CATEGORY_LABEL[slot]}`}>Remove</button>}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        <aside className="card space-y-5 border-t-4 !border-t-accent lg:sticky lg:top-20 lg:col-span-4 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto" aria-label="Build summary">
          <div>
            <div className="meta">Total ({ids.length} of {SLOTS.length} parts)</div>
            <div className="text-3xl font-semibold tabular-nums">{bdt(total)}</div>
            {budget && <div className={`text-sm ${total > budget ? "text-bad" : "text-muted"}`}>{total > budget ? `${bdt(total - budget)} over your budget` : `${bdt(budget - total)} left of ${bdt(budget)}`}</div>}
            {valid.some((c) => c.part.is_demo) && <div className="meta mt-1 text-warn">Includes demo placeholder prices.</div>}
          </div>
          <div aria-live="polite">
            <div className="meta mb-1">Compatibility</div>
            {check.error ? <Notice kind="error">{check.error}</Notice> : !ids.length ? <p className="text-sm text-muted">Choose a part to start.</p>
              : !check.data ? <Skeleton className="h-7 w-40" /> : <>
                {conflicts.length || !missing.length ? <CompatBadge status={status} />
                  : <><span className="tag border border-line bg-surface !px-3 !py-1 !text-xs text-ink">{ids.length > 1 ? "No conflicts so far" : "Incomplete build"}</span>
                    <p className="meta mt-1">Still needed: {missing.map((slot) => CATEGORY_LABEL[slot]).join(", ")}.</p></>}
                <p className="meta mt-1">{conflicts.length} conflict{conflicts.length === 1 ? "" : "s"} · {warnings.length} warning{warnings.length === 1 ? "" : "s"} · {unknown.length} not verified</p>
                {(warnings.length > 0 || unknown.length > 0) && <details className="mt-1 text-sm"><summary className="cursor-pointer text-accent">Show notes</summary>
                  <ul className="mt-1 space-y-1 text-muted">{[...warnings, ...unknown].map((f, i) => <li key={i}>{f.status === "warning" ? "⚠" : "•"} {f.message}</li>)}</ul></details>}
              </>}
          </div>
          <div>
            <div className="flex justify-between text-sm"><span>Estimated power</span><span className="tabular-nums">{peak} W{supply ? ` of ${supply} W` : ""}</span></div>
            <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-surface" role="meter" aria-label="Power supply load" aria-valuemin={0} aria-valuemax={100} aria-valuenow={load}>
              <div className={`h-full rounded-full transition-all ${loadColor}`} style={{ width: `${load}%` }} />
            </div>
            <p className="meta mt-1">{!peak ? "Choose a processor or graphics card to estimate power." : supply ? `${load}% of the supply. Recommended: ${power.recommended_psu_w} W or more.` : `Recommended supply: ${power.recommended_psu_w} W or more.`}</p>
            {power?.incomplete && <p className="meta text-warn">Some power data is missing: {power.unknown_inputs.join(", ")}.</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm">Budget (BDT)<input className="input mt-1" inputMode="numeric" placeholder="Optional" value={budgetText} onChange={(e) => go(selection, { budget: e.target.value.replace(/\D/g, "") })} /></label>
            <label className="text-sm">Main use<select className="input mt-1" value={purpose} onChange={(e) => go(selection, { purpose: e.target.value })}>{WORKLOADS.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></label>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-primary flex-1 !py-2 text-sm" disabled={!ids.length} aria-expanded={advising} onClick={() => setAdvising(!advising)}>Smart Advisor</button>
            <button type="button" className="btn-ghost !py-2 text-sm" disabled={!ids.length} onClick={share}>{copied ? "Link copied" : "Share"}</button>
            <button type="button" className="btn-ghost !py-2 text-sm" disabled={!Object.keys(selection).length} onClick={() => { setAdvising(false); go({}); }}>Clear</button>
          </div>
          {advising && ids.length > 0 && (
            <div className="rounded-xl bg-surface p-3 text-sm" aria-live="polite">
              {advice.error ? <p className="text-bad">{advice.error}</p> : !advice.data ? <p className="text-muted">Looking for better options…</p> : <>
                {advice.data.notes.map((n: string) => <p key={n} className="mb-2 text-warn">⚠ {n}</p>)}
                {advice.data.needs && <p className="text-muted">{advice.data.needs}</p>}
                {!advice.data.needs && !advice.data.suggestions.length && <p className="text-muted">No better swap found{budget ? " within your budget" : ". Enter a budget to see upgrades"}.</p>}
                <ul className="space-y-3">{advice.data.suggestions.map((s: any) => (
                  <li key={s.kind + s.category}>
                    <div className="font-medium">{s.kind === "save" ? "Save money" : "Upgrade"}: {CATEGORY_LABEL[s.category]}</div>
                    <div className="text-muted">{s.from_name} → {s.to_name}</div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="tabular-nums">{s.price_change < 0 ? "−" : "+"}{bdt(Math.abs(s.price_change))} · score {s.score_change >= 0 ? "+" : "−"}{Math.abs(s.score_change)}</span>
                      <button type="button" className="btn-ghost !px-3 !py-1 text-xs" onClick={() => choose(s.category, s.to_id)}>Apply</button>
                    </div>
                  </li>))}</ul>
                <p className="meta mt-3">Scores are estimates from published specifications, not benchmarks. {!budget && "Without a budget only savings are suggested."}</p>
              </>}
            </div>
          )}
        </aside>
      </div>

      {picking && <PartPicker key={picking} category={picking} parts={catalog.data.items} current={selection[picking]} selectedIds={ids}
        onPick={(id) => { choose(picking, id); setPicking(null); }} onClose={() => setPicking(null)} />}
    </div>
  );
}
export default function Page() { return <Suspense fallback={<Skeleton className="mt-12 h-[36rem]" />}><Builder /></Suspense>; }
