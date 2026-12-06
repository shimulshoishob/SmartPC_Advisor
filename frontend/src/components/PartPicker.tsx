"use client";
import { useEffect, useRef, useState } from "react";
import { bdt, CATEGORY_LABEL, spec } from "@/lib/format";
import { useCheck } from "@/lib/useCheck";
import { ErrorState, Skeleton } from "@/components/ui";
import { PartThumb } from "@/components/PartThumb";
import { HardwareIcon } from "@/components/HardwareIcon";
import { Icon } from "@/components/Icon";

/** Choose a part for one slot. Parts that do not fit the rest of the selection are hidden,
 *  or shown disabled with the reason. */
export function PartPicker({ category, parts, selectedIds, current, onPick, onClose }:
  { category: string; parts: any[]; selectedIds: number[]; current?: number; onPick: (id: number) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [compatibleOnly, setCompatibleOnly] = useState(true);
  const [text, setText] = useState("");
  const [attempt, setAttempt] = useState(0);
  const { data, error } = useCheck<any[]>("/api/builder/options", { component_ids: selectedIds, category }, attempt);
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); }, []);

  const byId = new Map(parts.map((p) => [p.id, p]));
  const all = (data ?? []).map((o) => ({ ...o, part: byId.get(o.id) })).filter((o) => o.part && o.part.price != null)
    .sort((a, b) => Number(a.status === "incompatible") - Number(b.status === "incompatible") || a.part.price - b.part.price);
  const matching = all.filter((o) => o.part.name.toLowerCase().includes(text.trim().toLowerCase()));
  const shown = matching.filter((o) => !compatibleOnly || o.status !== "incompatible");
  const hidden = matching.length - shown.length;

  return (
    <dialog ref={ref} aria-label={`Choose ${CATEGORY_LABEL[category]}`} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}
      className="m-auto w-[min(94vw,720px)] rounded-xl2 border border-line bg-card p-0 text-ink shadow-lift backdrop:bg-black/50">
      <div className="flex max-h-[85vh] flex-col p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2.5 text-xl font-semibold"><span className="icon-badge !h-9 !w-9"><HardwareIcon name={category} className="h-5 w-5" /></span>Choose {CATEGORY_LABEL[category]}</h2>
          <button type="button" className="grid h-9 w-9 place-items-center rounded-lg border border-line text-muted transition hover:border-accent/60 hover:text-ink" aria-label="Close" onClick={() => ref.current?.close()}><Icon name="x" className="h-5 w-5" /></button>
        </div>
        <input type="search" className="input mt-3" placeholder="Search by name" aria-label="Search parts" value={text} onChange={(e) => setText(e.target.value)} />
        <label className="mt-3 flex items-center gap-2 text-[15px]">
          <input type="checkbox" className="h-4 w-4 accent-accent" checked={compatibleOnly} onChange={(e) => setCompatibleOnly(e.target.checked)} />
          Compatible only
          {hidden > 0 && <span className="meta">({hidden} hidden that do not fit your other parts)</span>}
        </label>
        <div className="mt-3 min-h-40 flex-1 overflow-auto">
          {error ? <ErrorState message={error} onRetry={() => setAttempt((n) => n + 1)} /> : !data ? <Skeleton className="h-40" /> : (
            <ul className="divide-y divide-line">
              {shown.map(({ part, status, reasons }) => {
                const blocked = status === "incompatible";
                return (
                  <li key={part.id} className="flex items-center gap-3 py-3">
                    <div className={blocked ? "opacity-50" : ""}><PartThumb category={category} brand={part.brand} part={part} /></div>
                    <div className="min-w-0 flex-1 text-[15px]">
                      <div className={`font-medium ${blocked ? "text-muted" : ""}`}>{part.name}</div>
                      <div className="meta !text-[13px]">{Object.entries(part.specs).slice(0, 3).map(([k, v]) => spec(k, v).join(": ")).join(" · ")}</div>
                      {reasons.map((r: string) => <div key={r} className={`mt-1 flex items-start gap-1.5 text-sm ${blocked ? "text-bad" : "text-warn"}`}><Icon name={blocked ? "x" : "alert"} className="mt-0.5 h-4 w-4 shrink-0" />{r}</div>)}
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="font-semibold tabular-nums">{bdt(part.price)}</div>
                      <button type="button" disabled={blocked} className={`mt-1 !px-3.5 !py-1 text-[15px] ${part.id === current ? "btn-ghost" : "btn-primary"}`} onClick={() => onPick(part.id)}>
                        {part.id === current ? "Selected" : "Select"}</button>
                    </div>
                  </li>
                );
              })}
              {!shown.length && <li className="py-8 text-center text-sm text-muted">
                {hidden > 0 ? "No part here fits your other choices. Untick “Compatible only” to see why." : "No priced parts match."}</li>}
            </ul>
          )}
        </div>
      </div>
    </dialog>
  );
}
