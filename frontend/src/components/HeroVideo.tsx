"use client";
import { useEffect, useRef, useState } from "react";

/** The looping "PC → parts → upgraded PC" clip. Muted, inline, autoplaying, and paused when it is off screen
 *  or the visitor prefers reduced motion. If the video cannot play, the poster frame is shown instead. */
export function HeroVideo({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = true;
    const sync = () => { if (still.matches || !visible) v.pause(); else v.play().catch(() => {}); };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }, { threshold: .1 });
    io.observe(v); still.addEventListener("change", sync); sync();
    return () => { io.disconnect(); still.removeEventListener("change", sync); };
  }, []);

  return (
    <div className={`relative aspect-[4/3] overflow-hidden rounded-2xl border border-line/80 bg-[#060a13] shadow-lift ${className}`}>
      {failed ? (
        <img src="/media/hero-poster.jpg" alt="Gaming PC separating into parts and reassembling with upgraded components" className="h-full w-full object-cover" width={1200} height={900} />
      ) : (
        <video ref={ref} className="h-full w-full object-cover" autoPlay muted loop playsInline preload="auto" poster="/media/hero-poster.jpg"
          aria-label="A gaming PC separates into its parts, the parts are upgraded, and they reassemble into a more powerful PC" onError={() => setFailed(true)}>
          <source src="/media/hero-assembly.webm" type="video/webm" />
          <source src="/media/hero-assembly.mp4" type="video/mp4" />
        </video>
      )}
      <div aria-hidden className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/5" />
    </div>
  );
}
