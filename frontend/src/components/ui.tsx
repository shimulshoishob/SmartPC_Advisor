"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { COMPAT_LABEL } from "@/lib/format";

export function CompatBadge({ status }: { status: string }) {
  const c = COMPAT_LABEL[status] ?? COMPAT_LABEL.unknown;
  return <span title={c.hint} className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${c.cls}`}>{c.text}</span>;
}

export function ScoreBar({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <div title={hint}>
      <div className="flex justify-between text-sm"><span>{label}</span><span className="tabular-nums text-muted">{Math.round(value)}/100</span></div>
      <div className="mt-1 h-1.5 rounded-full bg-surface" role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-1.5 rounded-full bg-accent" style={{ width: `${Math.max(2, Math.min(100, value))}%` }} />
      </div>
    </div>
  );
}

export function Notice({ kind = "info", children }: { kind?: "info" | "warn" | "error"; children: React.ReactNode }) {
  const cls = { info: "bg-surface text-muted", warn: "bg-amber-50 text-warn", error: "bg-red-50 text-bad" }[kind];
  return <div role={kind === "error" ? "alert" : undefined} className={`rounded-xl px-4 py-3 text-sm ${cls}`}>{children}</div>;
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-bad">
      <span>{message}</span>
      <button type="button" className="btn-ghost !border-red-200 bg-white !px-4 !py-1.5 text-sm" onClick={onRetry}>Try again</button>
    </div>
  );
}

export function Skeleton({ className = "h-24" }: { className?: string }) { return <div className={`skeleton ${className}`} aria-hidden />; }

export function DemoBanner() {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => { api("/api/meta").then((m) => setMsg(m.banner)).catch(() => {}); }, []);
  if (!msg) return null;
  return <div className="bg-amber-50 text-warn text-center text-xs px-4 py-2" role="note">{msg}</div>;
}

export function PriceLine({ price, source, recorded, stale, demo, url }: { price?: string; source?: string | null; recorded?: string | null; stale?: boolean; demo?: boolean; url?: string | null }) {
  return (
    <div className="meta">
      Price recorded on {recorded ?? "—"}{source ? <> · {url ? <a className="text-accent underline" href={url} target="_blank" rel="noopener noreferrer">{source}</a> : source}</> : null}
      {demo && <span className="ml-1 font-medium text-warn">· demo placeholder, not a retailer price</span>}
      {stale && <span className="ml-1 font-medium text-warn">· ⚠ price may be outdated</span>}
    </div>
  );
}
