"use client";
import { useEffect, useRef, useState } from "react";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Fades its children up one after another when it scrolls into view. Content that is already on screen
 *  (or any content for visitors who prefer reduced motion) is never hidden. */
export function Reveal({ children, className = "", as: Tag = "div" }: { children: React.ReactNode; className?: string; as?: "div" | "section" | "ol" | "nav" }) {
  const ref = useRef<HTMLElement>(null);
  const [state, setState] = useState<"visible" | "armed" | "in">("visible");
  useEffect(() => {
    const el = ref.current!;
    if (calm()) return;
    // replays every time the element scrolls back into view
    const io = new IntersectionObserver(([e]) => setState(e.isIntersecting ? "in" : "armed"), { rootMargin: "0px 0px -8% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const T = Tag as any;
  return <T ref={ref} className={`${className} ${state === "armed" ? "reveal" : state === "in" ? "reveal in" : ""}`}>{children}</T>;
}

/** Starts a little smaller and grows to full size over the first stretch of scrolling, like a product shot settling in. */
export function ScrollScale({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (calm()) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const p = Math.min(1, scrollY / (innerHeight * .55));
      const e = 1 - Math.pow(1 - p, 3);
      el.style.transform = `scale(${.94 + .06 * e})`;
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    addEventListener("scroll", onScroll, { passive: true });
    return () => { removeEventListener("scroll", onScroll); cancelAnimationFrame(raf); };
  }, []);
  return <div ref={ref} className={`rise will-change-transform ${className}`} style={{ animationDelay: ".36s", transformOrigin: "50% 50%" }}>{children}</div>;
}
