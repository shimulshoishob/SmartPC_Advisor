"use client";
import Link from "next/link";
import { use } from "react";
import dynamic from "next/dynamic";
import { useApi } from "@/lib/useApi";
import { bdt, CATEGORY_LABEL, fmtDate, spec } from "@/lib/format";
import { ErrorState, Notice, PriceLine, Skeleton } from "@/components/ui";
import { ComponentImage } from "@/components/ComponentImage";
import { HardwareIcon } from "@/components/HardwareIcon";
import { Icon } from "@/components/Icon";

// the chart library is large and only needed when there is a price history to draw
const PriceChart = dynamic(() => import("@/components/PriceChart"), { ssr: false, loading: () => <Skeleton className="h-full" /> });

export default function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: c, error, reload } = useApi<any>(`/api/components/${id}`);
  const { data: h } = useApi<any>(`/api/components/${id}/prices`);
  if (error) return <div className="py-20"><ErrorState message={error} onRetry={reload} /></div>;
  if (!c || String(c.id) !== id) return <div className="py-12"><Skeleton className="h-96" /></div>;
  const p = c.price_info;
  return (
    <div className="py-6 sm:py-8">
      <nav aria-label="Breadcrumb" className="meta flex items-center gap-2"><Link href={`/components?category=${c.category}`} className="inline-flex items-center gap-1.5 text-accent hover:underline"><Icon name="back" className="h-4 w-4" /><HardwareIcon name={c.category} className="h-4 w-4" />{CATEGORY_LABEL[c.category]}</Link><span>·</span>{c.brand}</nav>
      <h1 className="h2 mt-1.5">{c.model}</h1>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section className="card order-last min-w-0 lg:order-none">
          <h2 className="h3">Specifications</h2>
          {!c.verified && <div className="mt-3"><Notice kind="warn">These specifications have not yet been verified by an administrator against the manufacturer source.</Notice></div>}
          <dl className="mt-3 divide-y divide-line text-[15px]">
            {Object.entries(c.specs).map(([k, v]) => { const [l, val] = spec(k, v); return <div key={k} className="flex justify-between gap-4 py-2"><dt className="capitalize text-muted">{l}</dt><dd className="text-right">{val}</dd></div>; })}
          </dl>
          <p className="meta mt-3">Only recorded specifications are shown.</p>
        </section>
        <section className="card min-w-0">
          <ComponentImage key={c.id} category={c.category} brand={c.brand} name={c.name} images={c.images} url={c.image_url} className="h-64" creditLinks gallery />
          <h2 className="h3 mt-3">Price</h2>
          {p ? <><div className="mt-3 text-3xl font-semibold tabular-nums text-accent">{bdt(p.amount)}</div>
            <PriceLine recorded={fmtDate(p.recorded_at)} source={p.source} url={p.product_url} stale={p.stale} demo={p.is_demo} />
            {p.availability && <div className="meta">Availability (verified): {p.availability.replace("_", " ")}</div>}</>
            : <p className="mt-3 text-muted">No price has been recorded for this component yet.</p>}
          <h3 className="mt-6 font-medium">Price history</h3>
          {h && h.sufficient_history ? (
            <div className="mt-2 h-48" role="img" aria-label="Recorded price history">
              <PriceChart records={h.records} />
            </div>
          ) : <p className="mt-1 text-sm text-muted">Not enough recorded prices to show a trend (two are needed).</p>}
          {h?.records?.length > 0 && <ul className="mt-3 text-sm text-muted">{h.records.map((r: any, i: number) => <li key={i}>{fmtDate(r.recorded_at)} · {bdt(r.amount)} · {r.source}{r.outdated ? " (marked outdated)" : ""}</li>)}</ul>}
        </section>
      </div>
      <section className="card mt-4">
        <h2 className="h3">Data &amp; references</h2>
        <ul className="mt-3 divide-y divide-line text-[15px]">
          {c.references.map((r: any, i: number) => (
            <li key={i} className="py-3">
              <span className="font-medium capitalize">{r.type}</span> · {r.url ? <a className="text-accent underline" href={r.url} target="_blank" rel="noopener noreferrer">{r.name}</a> : r.name}
              <span className="meta block">Collected {fmtDate(r.collected_at)}{r.amount ? ` · ${bdt(r.amount)}` : ""}{r.is_demo ? " · demo placeholder, not a retailer price" : ""}{r.verification ? ` · source ${r.verification}` : ""}{r.note ? ` · ${r.note}` : ""}</span>
            </li>
          ))}
          {!c.references.length && <li className="py-3 text-muted">No sources recorded.</li>}
        </ul>
        {c.benchmarks.length > 0 && <><h3 className="mt-4 font-medium">Benchmarks</h3><ul className="mt-2 text-sm">{c.benchmarks.map((b: any, i: number) => <li key={i}>{b.benchmark} {b.version}: {b.value} {b.unit} — {b.source}<span className="meta block">{b.methodology}</span></li>)}</ul></>}
        {!c.benchmarks.length && <p className="meta mt-3">No benchmark results are recorded for this component; performance estimates use published specifications.</p>}
      </section>
    </div>
  );
}
