"use client";
import { use, useEffect, useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "@/lib/api";
import { bdt, CATEGORY_LABEL, fmtDate, spec } from "@/lib/format";
import { Notice, PriceLine, Skeleton } from "@/components/ui";
import { ComponentImage } from "@/components/ComponentImage";

export default function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [c, setC] = useState<any>(null);
  const [h, setH] = useState<any>(null);
  const [err, setErr] = useState("");
  useEffect(() => { api(`/api/components/${id}`).then(setC).catch((e) => setErr(e.message)); api(`/api/components/${id}/prices`).then(setH).catch(() => {}); }, [id]);
  if (err) return <div className="py-20"><Notice kind="error">{err}</Notice></div>;
  if (!c) return <div className="py-12"><Skeleton className="h-64" /></div>;
  const p = c.price_info;
  return (
    <div className="py-12">
      <div className="meta">{CATEGORY_LABEL[c.category]} · {c.brand}</div>
      <h1 className="h2 mt-1">{c.model}</h1>
      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <section className="card">
          <h2 className="text-xl font-semibold">Specifications</h2>
          {!c.verified && <div className="mt-3"><Notice kind="warn">These specifications have not yet been verified by an administrator against the manufacturer source.</Notice></div>}
          <dl className="mt-4 divide-y divide-line text-sm">
            {Object.entries(c.specs).map(([k, v]) => { const [l, val] = spec(k, v); return <div key={k} className="flex justify-between gap-4 py-2"><dt className="capitalize text-muted">{l}</dt><dd className="text-right">{val}</dd></div>; })}
          </dl>
          <p className="meta mt-3">Only specifications with recorded data are shown.</p>
        </section>
        <section className="card">
          <ComponentImage key={c.id} category={c.category} brand={c.brand} name={c.name} images={c.images} url={c.image_url} className="h-64" creditLinks gallery />
          <h2 className="text-xl font-semibold">Price</h2>
          {p ? <><div className="mt-3 text-3xl font-semibold tabular-nums">{bdt(p.amount)}</div>
            <PriceLine recorded={fmtDate(p.recorded_at)} source={p.source} url={p.product_url} stale={p.stale} demo={p.is_demo} />
            {p.availability && <div className="meta">Availability (verified): {p.availability.replace("_", " ")}</div>}</>
            : <p className="mt-3 text-muted">No price has been recorded for this component yet.</p>}
          <h3 className="mt-6 font-medium">Price history</h3>
          {h && h.sufficient_history ? (
            <div className="mt-2 h-48" role="img" aria-label="Recorded price history">
              <ResponsiveContainer><LineChart data={h.records.map((r: any) => ({ d: fmtDate(r.recorded_at), v: r.amount }))}><CartesianGrid stroke="#e5e5ea" vertical={false} /><XAxis dataKey="d" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 11 }} width={60} domain={["auto", "auto"]} /><Tooltip formatter={(v: any) => bdt(Number(v))} /><Line type="monotone" dataKey="v" stroke="#0071e3" strokeWidth={2} dot /></LineChart></ResponsiveContainer>
            </div>
          ) : <p className="mt-1 text-sm text-muted">Not enough recorded prices to show a trend (at least two needed). We never create artificial history.</p>}
          {h?.records?.length > 0 && <ul className="mt-3 text-sm text-muted">{h.records.map((r: any, i: number) => <li key={i}>{fmtDate(r.recorded_at)} · {bdt(r.amount)} · {r.source}{r.outdated ? " (marked outdated)" : ""}</li>)}</ul>}
        </section>
      </div>
      <section className="card mt-5">
        <h2 className="text-xl font-semibold">Data &amp; References</h2>
        <ul className="mt-3 divide-y divide-line text-sm">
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
