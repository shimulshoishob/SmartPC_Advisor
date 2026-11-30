"use client";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { bdt, CATEGORY_LABEL, ORDER, fmtDate } from "@/lib/format";
import { useApi } from "@/lib/useApi";
import { ErrorState, Skeleton } from "@/components/ui";
import { ComponentImage } from "@/components/ComponentImage";

const Grid = ({ children }: { children: React.ReactNode }) => <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{children}</div>;
const Loading = () => <Grid>{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-[30rem]" />)}</Grid>;

function Catalog() {
  const sp = useSearchParams();
  // The filters live in the address, so Back, reload and shared links keep them.
  const asked = sp.get("category") ?? "";
  const cat = ORDER.includes(asked) ? asked : "cpu";
  const q = sp.get("q") ?? "";
  const brand = sp.get("brand") ?? "";
  const sort = sp.get("sort") ?? "name";
  const [text, setText] = useState(q);
  useEffect(() => setText(q), [q]);

  const set = (changes: Record<string, string>) => {
    const next = new URLSearchParams(sp.toString());
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    window.history.replaceState(null, "", `/components?${next}`);
  };
  // wait until typing stops before searching
  useEffect(() => {
    if (text === q) return;
    const t = setTimeout(() => set({ q: text }), 250);
    return () => clearTimeout(t);
  });

  const params = new URLSearchParams({ category: cat, sort, page_size: "60" });
  if (q) params.set("q", q);
  if (brand) params.set("brand", brand);
  const { data, error, loading, path, reload } = useApi<any>(`/api/components?${params}`);
  // never show one category's parts under another category's tab while loading
  const items: any[] | null = data && new URLSearchParams(path.split("?")[1]).get("category") === cat ? data.items : null;

  return (
    <div className="py-10 sm:py-12">
      <h1 className="h2">Browse <span className="gradient-text">Components</span></h1>
      <p className="mt-2 text-muted">Every part shows where its price and specifications came from.</p>

      <div className="z-30 -mx-4 mt-6 bg-page/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 md:sticky md:top-[98px] lg:top-[57px]">
        <div role="tablist" aria-label="Category" className="no-scrollbar flex gap-2 overflow-x-auto">
          {ORDER.map((c) => <button key={c} role="tab" aria-selected={cat === c} onClick={() => { setText(""); set({ category: c, brand: "", q: "" }); }}
            className={`chip ${cat === c ? "chip-on" : ""}`}>{CATEGORY_LABEL[c]}</button>)}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <input type="search" className="input col-span-2 sm:col-span-1" placeholder="Search by name" aria-label="Search" value={text} onChange={(e) => setText(e.target.value)} />
          <select className="input" aria-label="Brand" value={brand} onChange={(e) => set({ brand: e.target.value })}>
            <option value="">All brands</option>
            {brand && !data?.brands.includes(brand) && <option>{brand}</option>}
            {data?.brands.map((b: string) => <option key={b}>{b}</option>)}
          </select>
          <select className="input" aria-label="Sort" value={sort} onChange={(e) => set({ sort: e.target.value })}><option value="name">Name</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option></select>
        </div>
      </div>

      <p className="meta mb-3 mt-1 min-h-4" role="status">{items ? `${items.length} ${items.length === 1 ? "part" : "parts"}` : ""}</p>
      {error ? <ErrorState message={error} onRetry={reload} /> : !items ? <Loading /> : (
        <div className={`transition-opacity ${loading ? "opacity-60" : ""}`} aria-busy={loading}>
          <Grid>
            {items.map((c: any) => (
              <article key={c.id} className="card card-hover flex flex-col !p-4">
                <ComponentImage category={c.category} brand={c.brand} name={c.name} images={c.images} url={c.image_url} className="aspect-square" />
                <Link href={`/components/${c.id}`} className="group/link flex flex-1 flex-col px-1">
                  <div className="meta font-medium uppercase tracking-wide">{c.brand}</div>
                  <h2 className="mt-1 font-semibold leading-snug group-hover/link:text-accent">{c.model}</h2>
                  <div className="mt-auto pt-3">
                    <div className="text-2xl font-semibold tabular-nums text-accent">{c.price != null ? bdt(c.price) : <span className="text-base text-muted">No price recorded</span>}</div>
                    {c.price != null && <div className="meta">Recorded {fmtDate(c.price_recorded_at)}</div>}
                    <div className="mt-2 flex min-h-6 flex-wrap gap-1.5">
                      {c.is_demo && <span className="tag bg-warn-soft text-warn">demo placeholder</span>}
                      {c.price_stale && <span className="tag bg-warn-soft text-warn">⚠ price may be outdated</span>}
                      {!c.verified && <span className="tag bg-surface text-muted">Specifications not yet reviewed</span>}
                    </div>
                    <span className="mt-3 inline-block text-sm font-medium text-accent">View details →</span>
                  </div>
                </Link>
              </article>
            ))}
          </Grid>
          {!items.length && <div className="py-16 text-center text-muted">
            <p>No components match.</p>
            <button type="button" className="btn-ghost mt-4" onClick={() => { setText(""); set({ q: "", brand: "" }); }}>Clear search and brand</button>
          </div>}
        </div>
      )}
    </div>
  );
}
export default function Page() { return <Suspense fallback={<div className="py-12"><Loading /></div>}><Catalog /></Suspense>; }
