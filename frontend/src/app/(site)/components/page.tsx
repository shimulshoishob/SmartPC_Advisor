"use client";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { bdt, CATEGORY_LABEL, ORDER, fmtDate } from "@/lib/format";
import { Notice, Skeleton } from "@/components/ui";
import { ComponentImage } from "@/components/ComponentImage";

function Catalog() {
  const sp = useSearchParams();
  const [cat, setCat] = useState(sp.get("category") || "cpu");
  const [q, setQ] = useState("");
  const [brand, setBrand] = useState("");
  const [sort, setSort] = useState("name");
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    setData(null);
    const t = setTimeout(() => {
      const p = new URLSearchParams({ category: cat, sort, page_size: "60" });
      if (q) p.set("q", q); if (brand) p.set("brand", brand);
      api(`/api/components?${p}`).then(setData).catch((e) => setErr(e.message));
    }, 200);
    return () => clearTimeout(t);
  }, [cat, q, brand, sort]);

  return (
    <div className="py-12">
      <h1 className="h2">Components</h1>
      <p className="mt-2 text-muted">Every part shows where its price and specifications came from.</p>
      <div role="tablist" aria-label="Category" className="mt-6 flex gap-2 overflow-x-auto pb-1">
        {ORDER.map((c) => <button key={c} role="tab" aria-selected={cat === c} onClick={() => { setCat(c); setBrand(""); }}
          className={`whitespace-nowrap rounded-full border px-4 py-1.5 text-sm ${cat === c ? "border-ink bg-ink text-white" : "border-line hover:bg-surface"}`}>{CATEGORY_LABEL[c]}</button>)}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <input className="input" placeholder="Search by name" aria-label="Search" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input" aria-label="Brand" value={brand} onChange={(e) => setBrand(e.target.value)}><option value="">All brands</option>{data?.brands.map((b: string) => <option key={b}>{b}</option>)}</select>
        <select className="input" aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)}><option value="name">Name</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option></select>
      </div>
      {err && <div className="mt-4"><Notice kind="error">{err}</Notice></div>}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {!data && !err && Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-80" />)}
        {data?.items.map((c: any) => (
          <article key={c.id} className="card transition hover:shadow-md">
            <ComponentImage category={c.category} brand={c.brand} name={c.name} images={c.images} url={c.image_url} className="h-40" />
            <Link href={`/components/${c.id}`} className="block">
            <div className="meta">{c.brand}</div>
            <h2 className="mt-1 font-semibold">{c.model}</h2>
            <div className="mt-3 text-xl font-semibold tabular-nums">{c.price != null ? bdt(c.price) : "No price recorded"}</div>
            <div className="meta">{c.price != null ? `Recorded ${fmtDate(c.price_recorded_at)}` : ""}{c.is_demo ? " · demo placeholder" : ""}{c.price_stale ? " · ⚠ may be outdated" : ""}</div>
            {!c.verified && <div className="meta mt-1">Specifications not yet reviewed</div>}
            <span className="mt-3 inline-block text-sm font-medium text-accent">View details →</span>
            </Link>
          </article>
        ))}
      </div>
      {data && !data.items.length && <p className="mt-10 text-center text-muted">No components match. Try clearing the search or brand filter.</p>}
    </div>
  );
}
export default function Page() { return <Suspense fallback={<Skeleton className="mt-12 h-64" />}><Catalog /></Suspense>; }
