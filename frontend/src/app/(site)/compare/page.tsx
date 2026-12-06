"use client";
import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { post, store } from "@/lib/api";
import { bdt, CATEGORY_LABEL, ORDER } from "@/lib/format";
import { CompatBadge, Notice, Skeleton } from "@/components/ui";
import { HardwareIcon } from "@/components/HardwareIcon";
import { Icon } from "@/components/Icon";
import { PcMini } from "@/components/PcMini";
import { Reveal } from "@/components/Reveal";

type Row = { label: string; cell: (b: any) => React.ReactNode; key?: (b: any) => string; best?: string; icon?: string; bar?: (b: any) => number };

function Compare() {
  const sp = useSearchParams();
  const [ids, setIds] = useState<string[]>([]);
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState("");
  const [diffOnly, setDiffOnly] = useState(false);
  const [stuck, setStuck] = useState(false);
  const tiles = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = tiles.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting && e.boundingClientRect.bottom < 90), { rootMargin: "-70px 0px 0px 0px" });
    io.observe(el); return () => io.disconnect();
  });
  useEffect(() => { const q = sp.get("ids"); setIds((q ? q.split(",") : store.compare()).filter(Boolean).slice(0, 3)); }, [sp]);
  useEffect(() => { if (ids.length >= 2) post("/api/builds/compare", { build_ids: ids }).then(setData).catch((e) => setErr(e.message)); }, [ids]);

  if (ids.length < 2) return (
    <div className="mx-auto max-w-lg py-20 text-center">
      <span className="icon-badge mx-auto !h-14 !w-14"><Icon name="compare" className="h-7 w-7" /></span>
      <h1 className="h2 mt-4">Compare builds</h1>
      <p className="mt-2 text-muted">Choose “Compare” on two or three builds in the results, then return here.</p>
      <Link href="/build" className="btn-primary mt-6">Build My PC</Link>
    </div>);
  if (err) return <div className="py-12"><Notice kind="error">{err}</Notice></div>;
  if (!data) return <Skeleton className="mt-8 h-96" />;
  const B = data.builds, best = data.best;
  const score = (name: string, field: string) => ({ label: name, cell: (b: any) => `${Math.round(b.scores[field])}/100`, key: (b: any) => String(Math.round(b.scores[field])), best: field, bar: (b: any) => b.scores[field] } as Row);

  const groups: [string, Row[]][] = [
    ["Overview", [
      { label: "Total price", cell: (b) => bdt(b.total_price), key: (b) => String(b.total_price), best: "lowest_price" },
      { label: "Compatibility", cell: (b) => <CompatBadge status={b.compatibility.status} />, key: (b) => b.compatibility.status },
      score("Overall score", "overall"),
      { label: "Estimated power", cell: (b) => `${b.power.estimated_peak_w} W`, key: (b) => String(b.power.estimated_peak_w), best: "lowest_power" },
    ]],
    ["Scores", [score("Workload suitability", "workload"), score("Value for money", "value"), score("Budget utilisation", "budget"), score("Upgrade potential", "upgrade")]],
    ["Performance", [
      { label: "CPU performance index", cell: (b) => Math.round(b.workload_parts.cpu_mt), key: (b) => String(Math.round(b.workload_parts.cpu_mt)) },
      { label: "GPU performance index", cell: (b) => Math.round(b.workload_parts.gpu), key: (b) => String(Math.round(b.workload_parts.gpu)) },
    ]],
    ["Parts", ORDER.filter((c) => B.some((b: any) => b.components[c])).map((c) => ({ label: CATEGORY_LABEL[c], icon: c, cell: (b: any) => b.components[c]?.name ?? "—", key: (b: any) => b.components[c]?.name ?? "—" }))],
  ];

  return (
    <div className="py-6 sm:py-8">
      <header className="flex items-center justify-center gap-4 sm:gap-5">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-accent text-on-accent shadow-glow sm:h-16 sm:w-16"><Icon name="compare" className="h-7 w-7 sm:h-8 sm:w-8" /></span>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Compare builds</h1>
          <p className="mt-1 text-[15px] text-muted">The best value in a row is marked with a tick. Ties and trivial differences are not marked.</p>
        </div>
      </header>
      <div className="mt-6 flex justify-center">
        <label className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-[15px] ring-1 transition ${diffOnly ? "bg-accent text-on-accent ring-accent" : "bg-card ring-line"}`}><input type="checkbox" className="sr-only" checked={diffOnly} onChange={(e) => setDiffOnly(e.target.checked)} />{diffOnly && <Icon name="check" className="h-4 w-4" />}Show differences only</label>
      </div>
      <div className="sticky top-16 z-30 h-0"><div aria-hidden={!stuck} className={`absolute inset-x-[-1rem] top-0 border-b sm:inset-x-[-1.5rem] border-line/60 bg-page/85 backdrop-blur-xl transition duration-300 ${stuck ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-3 opacity-0"}`}>
        <div className="mx-auto grid max-w-6xl gap-5 px-4 py-2.5 sm:px-6" style={{ gridTemplateColumns: `repeat(${B.length}, minmax(0, 1fr))` }}>
          {B.map((b: any, i: number) => (
            <Link key={b.id} href={`/builds/${b.id}`} tabIndex={stuck ? 0 : -1} className="flex items-center justify-center gap-2 truncate text-sm font-medium hover:text-accent">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: i % 2 ? "rgb(var(--c-accent2))" : "rgb(var(--c-accent))" }} /><span className="truncate">{b.label || "Custom build"}</span>
            </Link>
          ))}
        </div>
      </div></div>

      <div ref={tiles} className="mx-auto mt-8 grid max-w-6xl gap-5" style={{ gridTemplateColumns: `repeat(${B.length}, minmax(0, 1fr))` }}>
        {B.map((b: any) => (
          <div key={b.id} className="group flex flex-col items-center text-center">
            <Link href={`/builds/${b.id}`} tabIndex={-1} aria-hidden className="relative flex w-full items-center justify-center overflow-hidden rounded-[28px] bg-card px-4 py-8 shadow-soft ring-1 ring-line/50 transition duration-500 group-hover:shadow-lift sm:py-10">
              <span aria-hidden className="absolute inset-0 opacity-70" style={{ background: `radial-gradient(60% 55% at 50% 45%, rgb(var(${B.indexOf(b) % 2 ? "--c-accent2" : "--c-accent"}) / .16), transparent 70%)` }} />
              <PcMini clean build={b} tone={B.indexOf(b) % 2} className="relative h-52 w-44 transition duration-500 group-hover:scale-105 sm:h-64 sm:w-52" />
            </Link>
            <Link href={`/builds/${b.id}`} className="mt-4 flex w-full items-center justify-between gap-3 rounded-2xl bg-card px-4 py-3.5 text-left shadow-soft ring-1 ring-line transition hover:ring-accent/60">
              <span className="min-w-0"><span className="block truncate text-[15px] font-semibold sm:text-lg">{b.label || "Custom build"}</span><span className="block truncate text-xs text-muted">{b.components.cpu?.name}</span></span>
              <span className="shrink-0 text-accent transition group-hover:translate-x-0.5"><Icon name="arrow" className="h-5 w-5" /></span>
              <span className="sr-only">View build</span>
            </Link>
          </div>
        ))}
      </div>

      <div className="mx-auto mt-12 max-w-6xl">
        {groups.map(([title, rows]) => {
          const shown = rows.filter((r) => !diffOnly || new Set(B.map((b: any) => (r.key ?? (() => ""))(b))).size > 1);
          if (!shown.length) return null;
          return (
            <Reveal as="section" key={title} className="mb-12">
              <h2 aria-label={title} className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h2>
              <hr className="mt-5 border-line" />
              {shown.map((r) => {
                const distinct = new Set(B.map((x: any) => (r.key ?? (() => ""))(x))).size > 1;
                return (
                  <div key={r.label} className="border-b border-line/50 py-8 last:border-0">
                    <div className="mb-4 text-center font-mono text-xs uppercase tracking-[.2em] text-muted">{r.label}</div>
                    <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${B.length}, minmax(0, 1fr))` }}>
                      {B.map((b: any) => {
                        const win = r.best && distinct && best[r.best] === b.id;
                        return (
                          <div key={b.id} className="flex flex-col items-center gap-3 text-center">
                            {r.icon && <HardwareIcon name={r.icon} className="h-12 w-12 text-ink" strokeWidth={1.4} />}
                            <div className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-lg font-medium transition ${win ? "bg-ok-soft font-semibold text-ok shadow-soft" : ""}`}>{r.cell(b)}{win && <Icon name="check" className="h-4 w-4" />}</div>
                            {r.bar && <div className="h-1.5 w-full max-w-[11rem] overflow-hidden rounded-full bg-line/60" aria-hidden><div className={`h-full rounded-full transition-all duration-700 ${win ? "bg-ok" : "bg-accent"}`} style={{ width: `${Math.max(3, Math.min(100, r.bar(b)))}%` }} /></div>}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </Reveal>
          );
        })}
      </div>
      <p className="meta mx-auto max-w-6xl">Performance indices are spec-based estimates, not benchmarks.</p>
    </div>
  );
}
export default function Page() { return <Suspense fallback={<Skeleton className="mt-8 h-96" />}><Compare /></Suspense>; }
