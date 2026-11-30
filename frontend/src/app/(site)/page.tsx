import Link from "next/link";
import { PartArt } from "@/components/PartArt";

const STEPS = [
  ["1", "Set your budget", "Enter an amount in Taka. We tell you honestly if it is not enough."],
  ["2", "Choose your workload", "Gaming, programming, editing, office or general use."],
  ["3", "Get a verified build", "Compatible parts, total price, power estimate and a reason for every choice."],
];
const PARTS = [
  ["cpu", "CPU"], ["gpu", "GPU"], ["motherboard", "Motherboard"], ["ram", "RAM"],
  ["storage", "Storage"], ["psu", "PSU"], ["case", "Case"], ["cooler", "Cooler"],
];
const FEATURES = [
  ["Build to your budget", "Recommendations never exceed your budget. If it cannot work, we show the shortfall and what drives the cost."],
  ["Compatibility you can trust", "Sockets, memory, clearances, connectors and power are checked by the server. Missing data is shown as “not verified”, never assumed fine."],
  ["Transparent pricing", "Every price shows when and where it was recorded. Old prices are flagged. We never call a recorded price “live”."],
  ["Explained scores", "Workload fit 45%, value 30%, budget use 15%, upgrade potential 10%. Open any build to see how it scored."],
  ["Swap and compare", "Replace a part and see price, power, score and compatibility change instantly. Compare up to three builds."],
  ["Share or print", "Export a PDF report with sources and dates, or share a read-only link that never silently changes."],
];
const FAQ = [
  ["Are the prices live?", "No. Prices are values recorded on the date shown, with their source. We display a warning when a record is old."],
  ["Which stores do you use?", "Prices come from administrator-reviewed records and permitted imports. We do not scrape retailers against their terms."],
  ["What does “Not fully verified” mean?", "No conflict was found, but a needed specification (for example GPU length) is missing, so we will not claim compatibility."],
  ["Do you use AI?", "No. Recommendations come from a deterministic, rule-based engine, so the same inputs and catalog always give the same result."],
];

export default function Home() {
  return (
    <>
      <section className="relative py-16 text-center sm:py-24">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-10 -z-10 mx-auto h-80 max-w-3xl rounded-full bg-accent/10 blur-3xl" />
        <p className="inline-block rounded-full border border-accent/20 bg-accent/5 px-4 py-1 text-sm font-medium text-accent">Build Smarter. Spend Better.</p>
        <h1 className="h1 mx-auto mt-6 max-w-3xl">Your Perfect PC Starts Here.</h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-muted">
          Choose your budget. Tell us what you need. Get a compatible PC build with transparent pricing and expert-backed recommendations.
        </p>
        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href="/build" className="btn-primary !px-7 !py-3 text-base">Build My PC</Link>
          <Link href="/builder" className="btn-ghost bg-white !px-7 !py-3 text-base">Pick Parts Yourself</Link>
          <Link href="/components" className="btn-ghost bg-white !px-7 !py-3 text-base">Explore Components</Link>
        </div>
        <nav className="mx-auto mt-16 grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Browse components by type">
          {PARTS.map(([id, label]) => (
            <Link key={id} href={`/components?category=${id}`} className="card card-hover group !p-3 hover:!border-accent">
              <PartArt category={id} className="mx-auto h-20 w-full transition duration-200 group-hover:scale-105" />
              <span className="mt-1 block text-sm font-medium group-hover:text-accent">{label}</span>
            </Link>
          ))}
        </nav>
      </section>

      <section className="py-16">
        <h2 className="h2 text-center">Three steps. That’s it.</h2>
        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          {STEPS.map(([n, t, d]) => (
            <div key={n} className="card card-hover"><div className="grid h-9 w-9 place-items-center rounded-full bg-accent text-sm font-semibold text-white"><span className="sr-only">Step </span>{n}</div><h3 className="mt-4 text-xl font-semibold">{t}</h3><p className="mt-2 text-muted">{d}</p></div>
          ))}
        </div>
      </section>

      <section className="py-16">
        <h2 className="h2 text-center">Why SmartPC_Advisor?</h2>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(([t, d]) => <div key={t} className="card card-hover"><h3 className="font-semibold">{t}</h3><p className="mt-2 text-sm text-muted">{d}</p></div>)}
        </div>
      </section>

      <section className="py-16">
        <h2 className="h2 text-center">Questions</h2>
        <div className="card mx-auto mt-8 max-w-2xl divide-y divide-line !py-2">
          {FAQ.map(([q, a]) => (
            <details key={q} className="py-4"><summary className="cursor-pointer font-medium">{q}</summary><p className="mt-2 text-muted">{a}</p></details>
          ))}
        </div>
      </section>
    </>
  );
}
