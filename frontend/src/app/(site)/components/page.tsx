"use client";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { bdt, CATEGORY_LABEL, ORDER, fmtDate, spec } from "@/lib/format";
import { useApi } from "@/lib/useApi";
import { ErrorState, Skeleton } from "@/components/ui";
import { ComponentImage } from "@/components/ComponentImage";
import { HardwareIcon } from "@/components/HardwareIcon";
import { Icon } from "@/components/Icon";

const Grid = ({ children }: { children: React.ReactNode }) => <div className="stagger grid gap-x-5 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{children}</div>;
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
    <div className="py-6 sm:py-8">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Components<span className="text-accent">.</span></h1>
      <p className="mt-2 text-lg text-muted">Prices and specifications with their sources.</p>

      <div className="z-30 -mx-4 mt-5 border-b border-line/60 bg-page/90 px-4 pb-3 pt-2 backdrop-blur-md sm:-mx-6 sm:px-6 md:sticky md:top-16">
        <div role="tablist" aria-label="Category" className="no-scrollbar flex gap-1 overflow-x-auto sm:justify-center">
          {ORDER.map((c) => (
            <button key={c} role="tab" aria-selected={cat === c} onClick={() => { setText(""); set({ category: c, brand: "", q: "" }); }}
              className={`group relative flex min-w-[84px] flex-col items-center gap-1.5 rounded-xl px-3 pb-3 pt-2 text-sm transition ${cat === c ? "text-accent" : "text-muted hover:text-ink"}`}>
              <HardwareIcon name={c} className="h-9 w-9 transition duration-200 group-hover:scale-110" strokeWidth={1.4} />
              <span className="whitespace-nowrap font-medium">{CATEGORY_LABEL[c]}</span>
              <span aria-hidden className={`absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-accent transition ${cat === c ? "opacity-100" : "opacity-0"}`} />
            </button>
          ))}
        </div>
      </div>
        <div className="mx-auto mt-4 grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-3">
          <input type="search" className="input col-span-2 !rounded-full !px-5 sm:col-span-1" placeholder="Search by name" aria-label="Search" value={text} onChange={(e) => setText(e.target.value)} />
          <select className="input !rounded-full !px-5" aria-label="Brand" value={brand} onChange={(e) => set({ brand: e.target.value })}>
            <option value="">All brands</option>
            {brand && !data?.brands.includes(brand) && <option>{brand}</option>}
            {data?.brands.map((b: string) => <option key={b}>{b}</option>)}
          </select>
          <select className="input !rounded-full !px-5" aria-label="Sort" value={sort} onChange={(e) => set({ sort: e.target.value })}><option value="name">Name</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option></select>
        </div>

      <p className="meta mb-3 mt-3 min-h-5" role="status">{items ? `${items.length} ${items.length === 1 ? "part" : "parts"}` : ""}</p>
      {error ? <ErrorState message={error} onRetry={reload} /> : !items ? <Loading /> : (
        <div className={`rounded-[28px] bg-surface/70 px-4 pb-12 pt-8 transition-opacity sm:rounded-[36px] sm:px-8 sm:pt-10 ${loading ? "opacity-60" : ""}`} aria-busy={loading}>
          <div className="mb-8 flex items-end justify-between gap-4">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Explore the {CATEGORY_LABEL[cat]} lineup<span className="text-accent">.</span></h2>
            <Link href="/compare" className="shrink-0 whitespace-nowrap text-base text-accent hover:underline sm:text-lg">Compare builds <span aria-hidden>›</span></Link>
          </div>
          <Grid>
            {items.map((c: any) => (
              <article key={c.id} className="group/card flex flex-col text-center">
                <ComponentImage tile category={c.category} brand={c.brand} name={c.name} images={c.images} url={c.image_url} className="aspect-[4/5] !rounded-[28px] shadow-soft transition duration-300 group-hover/card:-translate-y-1 group-hover/card:shadow-lift" />
                <Link href={`/components/${c.id}`} className="group/link flex flex-1 flex-col px-2">
                  <div className="mt-4 text-xs font-semibold uppercase tracking-wider text-[#c2410c]">{c.brand}</div>
                  <h2 className="mt-1 text-lg font-semibold leading-snug tracking-tight">{c.model}</h2>
                  {c.specs && <p className="mx-auto mt-1.5 max-w-[16rem] text-sm font-medium leading-snug text-muted">{Object.entries(c.specs).slice(0, 3).map(([k, v]) => { const [l, val] = spec(k, v); if (!/^[\d.,]+$/.test(String(val))) return String(val); const w = String(l).toLowerCase().split(" "); const u = /^(gb|w|mhz|ghz|mb)$/.test(w[w.length - 1]) ? w.pop()!.replace(/^(gb|mb)$/, (x) => x.toUpperCase()).replace(/^w$/, "W") : ""; return [val, u, w.join(" ")].filter(Boolean).join(" "); }).join(" · ")}</p>}
                  <div className="mt-auto pt-4">
                    <div className="text-[15px] text-ink">{c.price != null ? <>From <span className="font-semibold tabular-nums">{bdt(c.price)}</span></> : <span className="text-muted">No price recorded</span>}</div>
                    {c.price != null && <div className="meta">Recorded {fmtDate(c.price_recorded_at)}</div>}
                    <div className="mt-2 flex min-h-6 flex-wrap justify-center gap-1.5">
                      {c.is_demo && <span className="tag bg-warn-soft text-warn">demo placeholder</span>}
                      {c.price_stale && <span className="tag bg-warn-soft text-warn"><Icon name="alert" className="h-3.5 w-3.5" />price may be outdated</span>}
                      {!c.verified && <span className="tag bg-surface text-muted">Specifications not yet reviewed</span>}
                    </div>
                    <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-accent px-5 py-1.5 text-sm font-medium text-on-accent transition group-hover/link:brightness-110">View details <Icon name="arrow" className="h-4 w-4 transition group-hover/link:translate-x-0.5" /></span>
                  </div>
                </Link>
              </article>
            ))}
          </Grid>
          {!items.length && <div className="py-14 text-center text-muted">
            <HardwareIcon name={cat} className="mx-auto h-10 w-10 text-accent/60" strokeWidth={1.3} />
            <p className="mt-3">No components match.</p>
            <button type="button" className="btn-ghost mt-4" onClick={() => { setText(""); set({ q: "", brand: "" }); }}>Clear search and brand</button>
          </div>}
        </div>
      )}
    </div>
  );
}
export default function Page() { return <Suspense fallback={<div className="py-12"><Loading /></div>}><Catalog /></Suspense>; }
