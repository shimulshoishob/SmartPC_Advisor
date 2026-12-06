"use client";
import { COMPAT_LABEL } from "@/lib/format";
import { Icon } from "@/components/Icon";

export function CompatBadge({ status }: { status: string }) {
  const c = COMPAT_LABEL[status] ?? COMPAT_LABEL.unknown;
  return <span title={c.hint} className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-sm font-medium ${c.cls}`}><Icon name={status === "compatible" ? "check" : status === "incompatible" ? "x" : status === "warning" ? "alert" : "info"} className="h-4 w-4" />{c.text}</span>;
}

export function ScoreBar({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <div title={hint}>
      <div className="flex justify-between text-[15px]"><span>{label}</span><span className="tabular-nums text-muted">{Math.round(value)}/100</span></div>
      <div className="mt-1 h-1.5 rounded-full bg-surface" role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-1.5 rounded-full bg-accent transition-all duration-500" style={{ width: `${Math.max(2, Math.min(100, value))}%` }} />
      </div>
    </div>
  );
}

export function Notice({ kind = "info", children }: { kind?: "info" | "warn" | "error"; children: React.ReactNode }) {
  const cls = { info: "bg-surface text-muted", warn: "bg-warn-soft text-warn", error: "bg-bad-soft text-bad" }[kind];
  return <div role={kind === "error" ? "alert" : undefined} className={`rounded-xl px-4 py-3 text-[15px] ${cls}`}>{children}</div>;
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-bad-soft px-4 py-3 text-[15px] text-bad">
      <span>{message}</span>
      <button type="button" className="btn-ghost !border-bad/30 !px-4 !py-1.5 text-sm" onClick={onRetry}>Try again</button>
    </div>
  );
}

export function Skeleton({ className = "h-24" }: { className?: string }) { return <div className={`skeleton ${className}`} aria-hidden />; }

export function PriceLine({ price, source, recorded, stale, demo, url }: { price?: string; source?: string | null; recorded?: string | null; stale?: boolean; demo?: boolean; url?: string | null }) {
  return (
    <div className="meta">
      Price recorded on {recorded ?? "—"}{source ? <> · {url ? <a className="text-accent underline" href={url} target="_blank" rel="noopener noreferrer">{source}</a> : source}</> : null}
      {demo && <span className="ml-1 font-medium text-warn">· demo placeholder, not a retailer price</span>}
      {stale && <span className="ml-1 font-medium text-warn">· <Icon name="alert" className="inline h-3.5 w-3.5 align-[-2px]" /> price may be outdated</span>}
    </div>
  );
}
