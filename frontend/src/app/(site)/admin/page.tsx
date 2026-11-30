"use client";
import { useCallback, useEffect, useState } from "react";
import { api, post } from "@/lib/api";
import { Notice } from "@/components/ui";
import { ImageManager } from "@/components/ImageManager";

export default function Admin() {
  const [token, setToken] = useState("");
  const [email, setEmail] = useState(""); const [pw, setPw] = useState("");
  const [err, setErr] = useState(""); const [ok, setOk] = useState("");
  const [dash, setDash] = useState<any>(null); const [rules, setRules] = useState<any[]>([]); const [audit, setAudit] = useState<any[]>([]);
  const [sources, setSources] = useState<any[]>([]);
  const [w, setW] = useState({ workload: 45, value: 30, budget: 15, upgrade: 10 });
  const [price, setPrice] = useState({ component_id: "", amount: "", source_id: "", product_url: "" });

  useEffect(() => { try { setToken(sessionStorage.getItem("spa:admin") || ""); } catch {} }, []);
  const load = useCallback(async (t: string) => {
    try {
      const [d, r, a, s] = await Promise.all([api("/api/admin/dashboard", {}, t), api("/api/admin/compatibility-rules", {}, t), api("/api/admin/audit-events?limit=30", {}, t), api("/api/data-sources")]);
      setDash(d); setRules(r); setAudit(a); setSources(s);
    } catch (e: any) { setErr(e.message); if (/Authentication|token|Administrator/i.test(e.message)) { setToken(""); sessionStorage.removeItem("spa:admin"); } }
  }, []);
  useEffect(() => { if (token) load(token); }, [token, load]);

  const act = async (fn: () => Promise<any>, msg: string) => { setErr(""); setOk(""); try { await fn(); setOk(msg); await load(token); } catch (e: any) { setErr(e.message); } };

  if (!token) return (
    <form className="card mx-auto my-16 max-w-sm border-t-4 !border-t-accent !p-8" onSubmit={async (e) => { e.preventDefault(); setErr(""); try { const r = await post("/api/auth/login", { email, password: pw }); sessionStorage.setItem("spa:admin", r.access_token); setToken(r.access_token); setPw(""); } catch (x: any) { setErr(x.message); } }}>
      <h1 className="h2">Administrator</h1>
      <label className="mt-6 block text-sm font-medium" htmlFor="e">Email</label><input id="e" type="email" autoComplete="username" className="input mt-1" value={email} onChange={(e) => setEmail(e.target.value)} required />
      <label className="mt-4 block text-sm font-medium" htmlFor="p">Password</label><input id="p" type="password" autoComplete="current-password" className="input mt-1" value={pw} onChange={(e) => setPw(e.target.value)} required />
      {err && <div className="mt-4"><Notice kind="error">{err}</Notice></div>}
      <button className="btn-primary mt-6 w-full">Sign in</button>
    </form>);

  const sum = w.workload + w.value + w.budget + w.upgrade;
  const dq = dash?.data_quality;
  return (
    <div className="space-y-8 py-12">
      <div className="flex items-center justify-between"><h1 className="h2">Admin dashboard</h1><button className="btn-ghost" onClick={() => { sessionStorage.removeItem("spa:admin"); setToken(""); }}>Sign out</button></div>
      {err && <Notice kind="error">{err}</Notice>}{ok && <Notice>{ok}</Notice>}
      {dash && <>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[["Components", dash.total_components], ["Price records", dash.price_records], ["Inactive", dash.inactive], ["Builds generated", dash.recommendations_generated]].map(([l, v]) => <div key={l as string} className="card"><div className="meta">{l}</div><div className="text-2xl font-semibold">{v}</div></div>)}
        </div>
        <p className="meta">By category: {Object.entries(dash.by_category).map(([k, v]) => `${k} ${v}`).join(" · ")}</p>

        <ImageManager token={token} onChange={() => load(token)} />

        <section className="card"><h2 className="text-xl font-semibold">Data quality</h2>
          {[["unverified", "Unverified components"], ["stale_or_missing_prices", "Stale or missing prices"], ["incomplete_specs", "Incomplete specifications"], ["missing_sources", "Missing data source"]].map(([k, t]) => (
            <details key={k} className="mt-3"><summary className="cursor-pointer text-sm font-medium">{t} ({dq[k].length})</summary>
              <ul className="mt-2 max-h-56 space-y-1 overflow-auto text-sm text-muted">{dq[k].map((x: any, i: number) => <li key={i} className="flex justify-between gap-3"><span>#{x.id} {x.name} — {x.issue}</span>
                {k === "unverified" && <button className="text-accent" onClick={() => act(() => api(`/api/admin/components/${x.id}`, { method: "PATCH", body: JSON.stringify({ verified: true }) }, token), `Component #${x.id} marked verified`)}>Mark verified</button>}</li>)}</ul></details>))}
          <p className="meta mt-3">Only verify a component after checking its specifications against the manufacturer source.</p>
        </section>

        <section className="card"><h2 className="text-xl font-semibold">Record a price</h2>
          <form className="mt-4 grid gap-3 sm:grid-cols-5" onSubmit={(e) => { e.preventDefault(); act(() => post("/api/admin/price-records", { component_id: +price.component_id, amount: price.amount, source_id: +price.source_id, product_url: price.product_url || null }, token), "Price recorded"); }}>
            <input className="input" placeholder="Component ID" inputMode="numeric" required value={price.component_id} onChange={(e) => setPrice({ ...price, component_id: e.target.value })} />
            <input className="input" placeholder="Amount (BDT)" required value={price.amount} onChange={(e) => setPrice({ ...price, amount: e.target.value })} />
            <select className="input" required value={price.source_id} onChange={(e) => setPrice({ ...price, source_id: e.target.value })}><option value="">Source…</option>{sources.filter((s) => s.kind !== "demo").map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
            <input className="input" placeholder="Product URL (optional)" value={price.product_url} onChange={(e) => setPrice({ ...price, product_url: e.target.value })} />
            <button className="btn-primary">Save price</button>
          </form>
          <p className="meta mt-2">Add components, sources and benchmarks through the documented API (<code>/docs</code>). Recorded date defaults to now (UTC).</p>
        </section>

        <section className="card"><h2 className="text-xl font-semibold">Scoring weights</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">{(["workload", "value", "budget", "upgrade"] as const).map((k) => <label key={k} className="text-sm capitalize">{k} %<input type="number" className="input mt-1" value={w[k]} onChange={(e) => setW({ ...w, [k]: +e.target.value })} /></label>)}</div>
          <div className="mt-3 flex items-center gap-4"><span className={sum === 100 ? "text-ok" : "text-bad"}>Total {sum}%</span>
            <button className="btn-primary" disabled={sum !== 100} onClick={() => act(() => api("/api/admin/scoring-weights", { method: "PATCH", body: JSON.stringify({ workload: w.workload / 100, value: w.value / 100, budget: w.budget / 100, upgrade: w.upgrade / 100 }) }, token), "Weights saved as a new version")}>Save weights</button></div>
        </section>

        <section className="card"><h2 className="text-xl font-semibold">Compatibility rules</h2>
          <ul className="mt-3 divide-y divide-line text-sm">{rules.map((r) => <li key={r.id} className="flex items-center justify-between gap-3 py-2"><span><b>{r.name}</b> <span className="meta">({r.severity})</span><span className="meta block">{r.explanation}</span></span>
            <button className="btn-ghost !px-3 !py-1 text-sm" aria-pressed={r.active} onClick={() => act(() => api(`/api/admin/compatibility-rules/${r.id}`, { method: "PATCH", body: JSON.stringify({ active: !r.active }) }, token), `Rule ${r.active ? "deactivated" : "activated"}`)}>{r.active ? "Active" : "Inactive"}</button></li>)}</ul></section>

        <section className="card"><h2 className="text-xl font-semibold">Audit log</h2>
          <ul className="mt-3 max-h-72 space-y-1 overflow-auto text-sm text-muted">{audit.map((a) => <li key={a.id}>{new Date(a.created_at).toLocaleString("en-GB", { timeZone: "Asia/Dhaka" })} · {a.actor} · {a.action} {a.entity} {a.entity_id}</li>)}{!audit.length && <li>No events yet.</li>}</ul></section>
      </>}
    </div>
  );
}
