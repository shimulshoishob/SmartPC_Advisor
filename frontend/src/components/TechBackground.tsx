"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/** Circuit-board traces with light pulses running along them, drawn on one canvas behind the page.
 *  Each section of the site gets its own layout (seed) and density. Traces sit mostly at the edges so
 *  the content area stays calm. Pauses when the tab is hidden; reduced motion gets a still picture. */

type Variant = { seed: number; density: number; chips: number; speed: number };
const VARIANTS: Record<string, Variant> = {
  home: { seed: 11, density: 1, chips: 5, speed: 1 },
  build: { seed: 23, density: .6, chips: 2, speed: .8 },
  builder: { seed: 37, density: .7, chips: 3, speed: .8 },
  parts: { seed: 41, density: .75, chips: 3, speed: .9 },
  compare: { seed: 53, density: .6, chips: 2, speed: .8 },
  how: { seed: 67, density: .85, chips: 4, speed: .9 },
};
function variantFor(path: string): Variant {
  if (path === "/") return VARIANTS.home;
  if (path.startsWith("/builder")) return VARIANTS.builder;
  if (path.startsWith("/build") || path.startsWith("/results")) return VARIANTS.build;
  if (path.startsWith("/components")) return VARIANTS.parts;
  if (path.startsWith("/compare")) return VARIANTS.compare;
  if (path.startsWith("/how")) return VARIANTS.how;
  return VARIANTS.parts;
}

const CELL = 36;
const DIRS: [number, number][] = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
const rng = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
type Pt = [number, number];
type Trace = { pts: Pt[]; len: number[]; total: number };

function build(w: number, h: number, v: Variant) {
  const rand = rng(v.seed);
  const cols = Math.ceil(w / CELL), rows = Math.ceil(h / CELL);
  const traces: Trace[] = [];
  const target = Math.round((cols * rows) / 38 * v.density);
  const edge = Math.max(2, Math.round(cols * .24)); // traces start near the left and right edges
  for (let n = 0; n < target; n++) {
    const left = rand() < .5;
    let x = left ? Math.floor(rand() * edge) : cols - 1 - Math.floor(rand() * edge);
    let y = Math.floor(rand() * rows);
    let d = left ? (rand() < .5 ? 0 : rand() < .5 ? 1 : 7) : (rand() < .5 ? 4 : rand() < .5 ? 3 : 5);
    const pts: Pt[] = [[x * CELL, y * CELL]];
    const steps = 5 + Math.floor(rand() * 9);
    for (let s = 0; s < steps; s++) {
      const run = 1 + Math.floor(rand() * 4);
      x += DIRS[d][0] * run; y += DIRS[d][1] * run;
      pts.push([x * CELL, y * CELL]);
      const turn = rand() < .5 ? 1 : -1; // bend by 45 degrees, as PCB routing does
      d = (d + turn + 8) % 8;
      if (rand() < .35) d = (d + turn + 8) % 8;
    }
    const len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    traces.push({ pts, len, total: len[len.length - 1] });
  }
  const chips: { x: number; y: number; s: number }[] = [];
  for (let i = 0; i < v.chips; i++) {
    const left = i % 2 === 0, s = 3 + Math.floor(rand() * 2);
    chips.push({ x: (left ? 1 + Math.floor(rand() * (edge - s)) : cols - edge + Math.floor(rand() * (edge - s)) - 1) * CELL, y: (1 + Math.floor(rand() * Math.max(1, rows - s - 2))) * CELL, s: s * CELL });
  }
  return { traces, chips };
}

function trailAt(tr: Trace, dist: number): Pt {
  let i = 1; while (i < tr.len.length - 1 && tr.len[i] < dist) i++;
  const a = tr.pts[i - 1], b = tr.pts[i], k = (dist - tr.len[i - 1]) / Math.max(1, tr.len[i] - tr.len[i - 1]);
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}

export function TechBackground() {
  const ref = useRef<HTMLCanvasElement>(null);
  const path = usePathname();
  const variant = variantFor(path);

  useEffect(() => {
    const canvas = ref.current!, ctx = canvas.getContext("2d")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let w = 0, h = 0, raf = 0, last = 0, scene = build(1, 1, variant), base: HTMLCanvasElement | null = null;
    let pulses: { tr: number; at: number; speed: number }[] = [];
    let accent = "56 189 248", line = "120 130 160";
    const readColors = () => {
      const cs = getComputedStyle(document.documentElement);
      accent = cs.getPropertyValue("--c-accent").trim().replace(/\s+/g, " ") || accent;
      line = cs.getPropertyValue("--c-muted").trim().replace(/\s+/g, " ") || line;
    };
    const rgba = (c: string, a: number) => `rgb(${c} / ${a})`;

    const paintBase = () => {
      base = document.createElement("canvas"); base.width = canvas.width; base.height = canvas.height;
      const g = base.getContext("2d")!; g.scale(canvas.width / w, canvas.height / h);
      g.lineJoin = "round"; g.lineCap = "round";
      g.strokeStyle = rgba(line, .22); g.fillStyle = rgba(line, .22); g.lineWidth = 1.2;
      for (const t of scene.traces) {
        g.beginPath(); t.pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
        for (const p of [t.pts[0], t.pts[t.pts.length - 1]]) { g.beginPath(); g.arc(p[0], p[1], 3, 0, 6.3); g.stroke(); }
      }
      for (const c of scene.chips) { // chip outline with pins and a die
        g.strokeStyle = rgba(line, .3); g.strokeRect(c.x, c.y, c.s, c.s); g.strokeRect(c.x + c.s * .28, c.y + c.s * .28, c.s * .44, c.s * .44);
        for (let k = 1; k < 5; k++) { const o = (c.s * k) / 5; g.beginPath(); g.moveTo(c.x + o, c.y); g.lineTo(c.x + o, c.y - 8); g.moveTo(c.x + o, c.y + c.s); g.lineTo(c.x + o, c.y + c.s + 8); g.moveTo(c.x, c.y + o); g.lineTo(c.x - 8, c.y + o); g.moveTo(c.x + c.s, c.y + o); g.lineTo(c.x + c.s + 8, c.y + o); g.stroke(); }
      }
    };

    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      w = innerWidth; h = innerHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      scene = build(w, h, variant); readColors(); paintBase();
      pulses = scene.traces.map((_, tr) => ({ tr, at: Math.random() * 400, speed: (40 + Math.random() * 40) * variant.speed })).filter((_, i) => i % 3 === 0);
      draw(0);
    };

    const draw = (dt: number) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (base) ctx.drawImage(base, 0, 0);
      ctx.scale(canvas.width / w, canvas.height / h); ctx.lineCap = "round";
      for (const p of pulses) {
        const tr = scene.traces[p.tr]; p.at += p.speed * dt;
        if (p.at > tr.total + 90) p.at = -Math.random() * 300;
        const tail = Math.max(0, p.at - 70), head = Math.min(tr.total, p.at);
        if (head <= tail || head <= 0) continue;
        const a = trailAt(tr, tail), b = trailAt(tr, head);
        const g = ctx.createLinearGradient(a[0], a[1], b[0], b[1]);
        g.addColorStop(0, rgba(accent, 0)); g.addColorStop(1, rgba(accent, .75));
        ctx.strokeStyle = g; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(a[0], a[1]);
        for (let i = 1; i < tr.pts.length; i++) if (tr.len[i] > tail && tr.len[i - 1] < head) ctx.lineTo(...(tr.len[i] <= head ? tr.pts[i] : b));
        ctx.stroke();
        if (head < tr.total) { ctx.fillStyle = rgba(accent, .9); ctx.beginPath(); ctx.arc(b[0], b[1], 2.2, 0, 6.3); ctx.fill(); }
      }
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (now - last < 33) return; // 30 frames a second is plenty for slow pulses
      draw(Math.min((now - last) / 1000, .1)); last = now;
    };
    const run = () => { cancelAnimationFrame(raf); if (!still.matches && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); } };

    resize(); run();
    let timer = 0;
    const onResize = () => { clearTimeout(timer); timer = window.setTimeout(resize, 150); };
    const theme = new MutationObserver(() => { readColors(); paintBase(); draw(0); });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    addEventListener("resize", onResize); document.addEventListener("visibilitychange", run); still.addEventListener("change", run);
    return () => { cancelAnimationFrame(raf); clearTimeout(timer); theme.disconnect(); removeEventListener("resize", onResize); document.removeEventListener("visibilitychange", run); still.removeEventListener("change", run); };
  }, [variant]);

  return <canvas ref={ref} aria-hidden className="tech-bg pointer-events-none fixed inset-0 -z-10 h-full w-full" />;
}
