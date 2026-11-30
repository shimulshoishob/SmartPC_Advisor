import Link from "next/link";
import { CompatBadge } from "@/components/ui";

export const metadata = { title: "How It Works — SmartPC_Advisor" };
const PIPE = ["Validate your requirements", "Split the budget by workload", "Filter candidate parts that have a recorded price", "Combine parts and apply hard compatibility rules", "Reject any build with a known critical conflict", "Estimate power and choose a suitable PSU", "Score workload fit, value, budget use and upgrade potential", "Rank and return up to three distinct builds with explanations"];
const SCORE = [
  ["W", "Workload suitability", 45, "How well CPU, GPU, RAM and storage fit your purpose."],
  ["V", "Value for money", 30, "Workload fit per Taka, relative to the other valid builds."],
  ["B", "Budget use", 15, "Reaches 100 at 90% of budget; spending more never scores higher."],
  ["U", "Upgrade potential", 10, "Free RAM slots, memory ceiling, free M.2 slots, PSU headroom."],
] as const;
const STATES = [
  ["compatible", "Every rule was evaluated and passed."],
  ["warning", "No critical conflict; see the notes."],
  ["unknown", "A needed specification is missing. We do not guess."],
  ["incompatible", "Never recommended."],
] as const;

export default function Page() {
  return (
    <article className="mx-auto max-w-3xl py-14">
      <header className="text-center">
        <p className="eyebrow">Rule-based, not AI</p>
        <h1 className="h1 mt-5 !text-4xl sm:!text-5xl">How It <span className="gradient-text">Works</span></h1>
        <p className="mt-4 text-lg text-muted">A deterministic, rule-based engine. No machine learning, no hidden steps.</p>
      </header>

      <ol className="mt-10 grid gap-3 sm:grid-cols-2">
        {PIPE.map((p, i) => <li key={p} className="card card-hover flex items-center gap-4 !p-4"><span className="step-dot" aria-hidden>{i + 1}</span><span className="text-sm font-medium">{p}</span></li>)}
      </ol>

      <h2 className="mt-16 text-2xl font-semibold">The score</h2>
      <p className="mt-2 text-muted"><code className="rounded-lg bg-surface px-2 py-0.5 text-ink">S = 0.45·W + 0.30·V + 0.15·B + 0.10·U</code>, each factor on a 0–100 scale. Administrators can adjust the weights; every build stores the formula version it was scored with.</p>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2">
        {SCORE.map(([letter, name, weight, text]) => (
          <li key={letter} className="card !p-5">
            <div className="flex items-baseline justify-between"><b>{letter} — {name}</b><span className="gradient-text text-xl font-semibold">{weight}%</span></div>
            <div className="mt-2 h-1.5 rounded-full bg-surface" aria-hidden><div className="h-1.5 rounded-full bg-gradient-to-r from-accent to-accent2" style={{ width: `${weight * 2}%` }} /></div>
            <p className="mt-3 text-sm text-muted">{text}</p>
          </li>
        ))}
      </ul>

      <h2 className="mt-16 text-2xl font-semibold">What the performance numbers are</h2>
      <p className="card mt-4 text-muted">Performance indices are <b className="text-ink">spec-based estimates</b> (cores × clock speed, GPU compute throughput, VRAM, RAM and storage capacity). They are not benchmark results. Where a recognised benchmark with a documented method is recorded for a part, it is shown with its source.</p>

      <h2 className="mt-16 text-2xl font-semibold">Compatibility states</h2>
      <ul className="card mt-4 divide-y divide-line !py-1">
        {STATES.map(([status, text]) => <li key={status} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:gap-4"><span className="sm:w-56"><CompatBadge status={status} /></span><span className="text-sm text-muted">{text}</span></li>)}
      </ul>

      <h2 className="mt-16 text-2xl font-semibold">Power figures</h2>
      <p className="card mt-4 text-muted">System power is an estimate (CPU power + GPU board power + an allowance for other parts, with 30% headroom). Wattage alone does not prove a PSU is good.</p>

      <div className="mt-12 text-center"><Link href="/build" className="btn-primary !px-7 !py-3">Try it with your budget</Link></div>
    </article>
  );
}
