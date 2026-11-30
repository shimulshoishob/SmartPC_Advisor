"use client";
import { useEffect, useRef, useState } from "react";
import { SLIDE_MS, prefersReducedMotion } from "@/lib/slideshow";

/** Large view of a component's photos, changing automatically. Esc or a click outside closes it. */
export function PreviewDialog({ name, slides, thumbs = slides, start, onClose, children }: { name: string; slides: string[]; thumbs?: string[]; start: number; onClose: () => void; children?: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(start);
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());
  const many = slides.length > 1;
  const step = (n: number) => setIndex((i) => (i + n + slides.length) % slides.length);

  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); }, []);
  useEffect(() => {
    if (!playing || !many) return;
    const t = setTimeout(() => setIndex((i) => (i + 1) % slides.length), SLIDE_MS);
    return () => clearTimeout(t);
  }, [playing, many, index, slides.length]);

  return (
    <dialog ref={ref} aria-label={`Photos of ${name}`} onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}
      onKeyDown={(e) => { if (many && e.key === "ArrowRight") step(1); if (many && e.key === "ArrowLeft") step(-1); }}
      className="m-auto w-[min(94vw,960px)] rounded-xl2 border border-line bg-card p-0 text-ink shadow-lift backdrop:bg-black/80">
      <div className="p-4">
        <div className="flex items-start justify-between gap-4">
          <h2 className="font-semibold">{name}</h2>
          <button type="button" className="btn-ghost !px-3 !py-1 text-sm" onClick={() => ref.current?.close()}>Close</button>
        </div>
        <div className="mt-3 rounded-xl bg-surface">
          <img key={slides[index]} src={slides[index]} alt={`${name}, photo ${index + 1} of ${slides.length}`} referrerPolicy="no-referrer" className="fade-in h-[62vh] w-full object-contain p-2" />
        </div>
        {children}
        {many && <>
          <div className="mt-3 flex items-center justify-center gap-3 text-sm">
            <button type="button" className="btn-ghost !px-3 !py-1" onClick={() => step(-1)}>← Previous</button>
            <button type="button" className="btn-ghost !px-3 !py-1" onClick={() => setPlaying(!playing)}>{playing ? "Pause" : "Play"}</button>
            <button type="button" className="btn-ghost !px-3 !py-1" onClick={() => step(1)}>Next →</button>
            <span className="tabular-nums text-muted">{index + 1} / {slides.length}</span>
          </div>
          <div className="mt-3 flex justify-center gap-2 overflow-x-auto pb-1">
            {slides.map((s, i) => (
              <button key={s} type="button" aria-label={`Show photo ${i + 1}`} aria-pressed={i === index} onClick={() => setIndex(i)}
                className={`h-14 w-16 shrink-0 overflow-hidden rounded-lg border-2 bg-surface ${i === index ? "border-accent" : "border-transparent"}`}>
                <img src={thumbs[i]} alt="" className="h-full w-full object-contain" />
              </button>
            ))}
          </div>
        </>}
      </div>
    </dialog>
  );
}
