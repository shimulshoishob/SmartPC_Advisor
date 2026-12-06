import Link from "next/link";
import { CompatBadge } from "@/components/ui";
import { Icon, type IconName } from "@/components/Icon";
import { HeroVideo } from "@/components/HeroVideo";
import { Reveal } from "@/components/Reveal";

export const metadata = { title: "How It Works — SmartPC_Advisor" };
const PIPE: [IconName, string, string][] = [
  ["list", "Validate", "Check the budget and purpose you entered."],
  ["wallet", "Split the budget", "Divide it across parts by workload."],
  ["tag", "Filter parts", "Keep only parts with a recorded price."],
  ["shield", "Apply compatibility rules", "Combine parts and reject any build with a known critical conflict."],
  ["bolt", "Estimate power", "Add up part power and choose a suitable PSU."],
  ["chart", "Score", "Rate workload fit, value, budget use and upgrade potential."],
  ["compare", "Rank", "Return up to three distinct builds, each with its reasons."],
];
const SCORE = [
  ["W", "Workload suitability", 45, "How well CPU, GPU, RAM and storage fit your purpose."],
  ["V", "Value for money", 30, "Workload fit per Taka, relative to the other valid builds."],
  ["B", "Budget use", 15, "Reaches 100 at 90% of budget. Spending more never scores higher."],
  ["U", "Upgrade potential", 10, "Free RAM and M.2 slots, memory ceiling, PSU headroom."],
] as const;
const STATES = [
  ["compatible", "Every rule was evaluated and passed."],
  ["warning", "No critical conflict. See the notes."],
  ["unknown", "A needed specification is missing, so nothing is assumed."],
  ["incompatible", "Never recommended."],
] as const;

const CHIPS = [
  { t: "Graphics", s: "Triple fan", cls: "left-[2%] top-[14%]", d: "0s" },
  { t: "Memory", s: "DDR5", cls: "right-[2%] top-[24%]", d: "1.2s" },
  { t: "Power", s: "850 W", cls: "bottom-[10%] left-[6%]", d: "2.4s" },
  { t: "Compatibility", s: "Checked", cls: "bottom-[16%] right-[3%]", d: ".6s" },
];

export default function Page() {
  return (
    <article className="py-4 sm:py-6">
      <section aria-label="Overview" className="relative isolate overflow-hidden rounded-[28px] bg-surface text-ink ring-1 ring-line/50 sm:rounded-[36px]">
        <div aria-hidden className="absolute inset-0 -z-10 opacity-70" style={{ backgroundImage: "linear-gradient(rgb(var(--c-accent)/.09) 1px,transparent 1px),linear-gradient(90deg,rgb(var(--c-accent)/.09) 1px,transparent 1px)", backgroundSize: "44px 44px", maskImage: "radial-gradient(70% 70% at 70% 50%,#000,transparent)" }} />
        <div aria-hidden className="absolute -right-20 top-0 -z-10 h-[30rem] w-[30rem] rounded-full bg-accent/25 blur-[110px]" />
        <div aria-hidden className="absolute -left-24 bottom-0 -z-10 h-64 w-64 rounded-full bg-accent2/20 blur-[100px]" />

        <div className="grid items-center gap-2 px-6 py-8 sm:px-10 lg:grid-cols-[1fr_1.05fr] lg:gap-6 lg:py-10">
          <div>
            <p className="rise font-mono text-xs uppercase tracking-[.25em] text-accent">Rule-based, no AI</p>
            <h1 className="rise mt-2 text-4xl font-semibold tracking-tight sm:text-[2.75rem]" style={{ animationDelay: ".08s" }}>How it works<span className="text-accent">.</span></h1>
            <p className="rise mt-3 max-w-md text-base text-muted sm:text-lg" style={{ animationDelay: ".16s" }}>The same inputs and catalog always give the same builds.</p>
            <div className="rise mt-6 flex flex-wrap gap-3" style={{ animationDelay: ".24s" }}>
              <Link href="/build" className="btn-pill-fill !px-5 !py-2 !text-sm">Build My PC</Link>
              <a href="#pipeline" className="btn-pill-line !px-5 !py-2 !text-sm">See the steps</a>
            </div>
          </div>

          <div className="rise relative mx-auto w-full max-w-lg" style={{ animationDelay: ".2s" }}>
            <HeroVideo className="!rounded-3xl shadow-lift" />
            {CHIPS.map((c) => (
              <div key={c.t} aria-hidden className={`chip-float pointer-events-none absolute hidden rounded-lg border border-line bg-card/85 px-2.5 py-1 text-xs shadow-soft backdrop-blur sm:block ${c.cls}`} style={{ animationDelay: c.d }}>
                <div className="flex items-center gap-1.5 font-mono text-xs uppercase tracking-widest text-accent"><span className="relative flex h-1.5 w-1.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent/70" /><span className="relative h-1.5 w-1.5 rounded-full bg-accent" /></span>{c.t}</div>
                <div className="font-medium">{c.s}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="pipeline" className="scroll-mt-24 pt-14" aria-labelledby="pipe-h">
        <Reveal>
          <p className="eyebrow">The pipeline</p>
          <h2 id="pipe-h" className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Budget in. Build out.</h2>
        </Reveal>
        <Reveal as="ol" className="stagger mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PIPE.map(([icon, title, text], i) => (
            <li key={title} className="group relative overflow-hidden rounded-3xl bg-surface/80 p-6 shadow-soft ring-1 ring-line/50 transition duration-300 hover:-translate-y-1 hover:shadow-lift hover:ring-accent/50">
              <span aria-hidden className="absolute -right-3 -top-5 select-none font-mono text-8xl font-semibold text-accent/10 transition group-hover:text-accent/20">{String(i + 1).padStart(2, "0")}</span>
              <span className="loop-bob relative grid h-12 w-12 place-items-center rounded-2xl bg-accent/12 text-accent ring-1 ring-accent/25" style={{ animationDelay: `${i * .4}s` }}><Icon name={icon} className="h-6 w-6" /></span>
              <h3 className="relative mt-5 text-xl font-semibold"><span className="mr-2 font-mono text-sm text-accent">{String(i + 1).padStart(2, "0")}</span>{title}</h3>
              <p className="relative mt-1.5 text-[15px] text-muted">{text}</p>
            </li>
          ))}
          <li className="flex flex-col justify-center rounded-3xl bg-accent p-6 text-on-accent">
            <h3 className="text-xl font-semibold">Try it with your budget</h3>
            <Link href="/build" className="mt-4 inline-flex w-fit items-center gap-2 rounded-full bg-on-accent px-5 py-2 text-[15px] font-medium text-accent transition hover:opacity-90">Build My PC <Icon name="arrow" className="h-4 w-4" /></Link>
          </li>
        </Reveal>
      </section>

      <section className="mt-14 overflow-hidden rounded-[28px] bg-surface p-6 text-ink ring-1 ring-line/50 sm:rounded-[36px] sm:p-10" aria-labelledby="score-h">
        <Reveal>
          <p className="font-mono text-xs uppercase tracking-[.25em] text-accent">Scoring</p>
          <h2 id="score-h" className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">The score<span className="text-accent">.</span></h2>
          <p className="mt-3 max-w-3xl text-muted"><code className="rounded-md bg-card px-2 py-0.5 font-mono text-[15px] text-ink">S = 0.45·W + 0.30·V + 0.15·B + 0.10·U</code>, each factor from 0 to 100. Administrators can adjust the weights, and each build records the formula version used.</p>
        </Reveal>
        <Reveal as="div" className="stagger mt-8 grid gap-4 sm:grid-cols-2">
          {SCORE.map(([letter, name, weight, text]) => (
            <div key={letter} className="rounded-2xl bg-card p-5 shadow-soft ring-1 ring-line/50 transition hover:ring-accent/50">
              <div className="flex items-baseline justify-between gap-3"><b className="font-medium">{name}</b><span className="font-mono text-3xl font-semibold text-accent">{weight}%</span></div>
              <div className="mt-3 h-1.5 rounded-full bg-line/70" aria-hidden><div className="h-1.5 rounded-full bg-gradient-to-r from-accent to-accent2" style={{ width: `${weight * 2}%` }} /></div>
              <p className="mt-3 text-[15px] text-muted">{text}</p>
            </div>
          ))}
        </Reveal>
      </section>

      <section className="grid gap-6 pb-10 pt-14 lg:grid-cols-2" aria-label="Compatibility and estimates">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Compatibility states</h2>
          <ul className="mt-3 divide-y divide-line rounded-3xl bg-surface/80 px-5 py-1">
            {STATES.map(([status, text]) => <li key={status} className="flex flex-col gap-1.5 py-3"><span><CompatBadge status={status} /></span><span className="text-muted">{text}</span></li>)}
          </ul>
        </div>
        <div className="space-y-6">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Performance numbers</h2>
            <p className="mt-3 rounded-3xl bg-surface/80 p-5 text-muted">Spec-based estimates from cores, clock speed, GPU throughput, VRAM, RAM and storage capacity. They are not benchmarks. Where a documented benchmark is recorded for a part, it is shown with its source.</p>
          </div>
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Power figures</h2>
            <p className="mt-3 rounded-3xl bg-surface/80 p-5 text-muted">CPU power plus GPU board power plus an allowance for other parts, with 30% headroom. Wattage alone does not prove a PSU is good.</p>
          </div>
        </div>
      </section>

    </article>
  );
}
