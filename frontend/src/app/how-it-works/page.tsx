export const metadata = { title: "How It Works — SmartPC_Advisor" };
const PIPE = ["Validate your requirements", "Split the budget by workload", "Filter candidate parts that have a recorded price", "Combine parts and apply hard compatibility rules", "Reject any build with a known critical conflict", "Estimate power and choose a suitable PSU", "Score workload fit, value, budget use and upgrade potential", "Rank and return up to three distinct builds with explanations"];
export default function Page() {
  return (
    <article className="mx-auto max-w-2xl py-16">
      <h1 className="h1 !text-4xl sm:!text-5xl">How It Works</h1>
      <p className="mt-4 text-lg text-muted">A deterministic, rule-based engine. No machine learning, no hidden steps.</p>
      <ol className="mt-8 list-decimal space-y-2 pl-5">{PIPE.map((p) => <li key={p}>{p}</li>)}</ol>
      <h2 className="mt-12 text-2xl font-semibold">The score</h2>
      <p className="mt-2 text-muted"><code>S = 0.45·W + 0.30·V + 0.15·B + 0.10·U</code>, each factor on a 0–100 scale. Administrators can adjust the weights; every build stores the formula version it was scored with.</p>
      <ul className="mt-4 space-y-2 text-muted">
        <li><b className="text-ink">W — workload suitability:</b> how well CPU, GPU, RAM and storage fit your purpose.</li>
        <li><b className="text-ink">V — value for money:</b> workload fit per Taka, relative to the other valid builds.</li>
        <li><b className="text-ink">B — budget use:</b> reaches 100 at 90% of budget; spending more never scores higher.</li>
        <li><b className="text-ink">U — upgrade potential:</b> free RAM slots, memory ceiling, free M.2 slots, PSU headroom.</li>
      </ul>
      <h2 className="mt-12 text-2xl font-semibold">What the performance numbers are</h2>
      <p className="mt-2 text-muted">Performance indices are <b className="text-ink">spec-based estimates</b> (cores × clock speed, GPU compute throughput, VRAM, RAM and storage capacity). They are not benchmark results. Where a recognised benchmark with a documented method is recorded for a part, it is shown with its source.</p>
      <h2 className="mt-12 text-2xl font-semibold">Compatibility states</h2>
      <ul className="mt-2 space-y-1 text-muted">
        <li><b className="text-ink">Verified compatible:</b> every rule was evaluated and passed.</li>
        <li><b className="text-ink">Compatible with warnings:</b> no critical conflict; see the notes.</li>
        <li><b className="text-ink">Not fully verified:</b> a needed specification is missing. We do not guess.</li>
        <li><b className="text-ink">Incompatible:</b> never recommended.</li>
      </ul>
      <h2 className="mt-12 text-2xl font-semibold">Power figures</h2>
      <p className="mt-2 text-muted">System power is an estimate (CPU power + GPU board power + an allowance for other parts, with 30% headroom). Wattage alone does not prove a PSU is good.</p>
    </article>
  );
}
