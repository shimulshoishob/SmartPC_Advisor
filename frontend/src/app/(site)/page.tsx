import Link from "next/link";
import { PartArt } from "@/components/PartArt";
import { Icon, type IconName } from "@/components/Icon";

const STEPS = [
  ["1", "Set your budget", "Enter an amount in Taka. We tell you honestly if it is not enough."],
  ["2", "Choose your workload", "Gaming, programming, editing, office or general use."],
  ["3", "Get a verified build", "Compatible parts, total price, power estimate and a reason for every choice."],
];
const PARTS = [
  ["cpu", "CPU"], ["gpu", "GPU"], ["motherboard", "Motherboard"], ["ram", "RAM"],
  ["storage", "Storage"], ["psu", "PSU"], ["case", "Case"], ["cooler", "Cooler"],
];
const FEATURES: [IconName, string, string][] = [
  ["wallet", "Build to your budget", "Recommendations never exceed your budget. If it cannot work, we show the shortfall and what drives the cost."],
  ["shield", "Compatibility you can trust", "Sockets, memory, clearances, connectors and power are checked by the server. Missing data is shown as “not verified”, never assumed fine."],
  ["tag", "Transparent pricing", "Every price shows when and where it was recorded. Old prices are flagged. We never call a recorded price “live”."],
  ["chart", "Explained scores", "Workload fit 45%, value 30%, budget use 15%, upgrade potential 10%. Open any build to see how it scored."],
  ["swap", "Swap and compare", "Replace a part and see price, power, score and compatibility change instantly. Compare up to three builds."],
  ["share", "Share or print", "Export a PDF report with sources and dates, or share a read-only link that never silently changes."],
];
const PROMISES: [IconName, string][] = [["shield", "Checked compatibility"], ["tag", "Dated prices"], ["chart", "Explained scores"]];
const FAQ = [
  ["Are the prices live?", "No. Prices are values recorded on the date shown, with their source. We display a warning when a record is old."],
  ["Which stores do you use?", "Prices come from administrator-reviewed records and permitted imports. We do not scrape retailers against their terms."],
  ["What does “Not fully verified” mean?", "No conflict was found, but a needed specification (for example GPU length) is missing, so we will not claim compatibility."],
  ["Do you use AI?", "No. Recommendations come from a deterministic, rule-based engine, so the same inputs and catalog always give the same result."],
];

export default function Home() {
  return (
    <>
      <section className="relative py-14 text-center sm:py-24">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 mx-auto h-72 max-w-3xl rounded-full bg-gradient-to-r from-accent/20 to-accent2/20 blur-3xl" />
        <p className="eyebrow">Build Smarter. Spend Better.</p>
        <h1 className="h1 mx-auto mt-6 max-w-3xl sm:!text-7xl">Your Perfect PC <span className="gradient-text">Starts Here.</span></h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-muted">
          Choose your budget. Tell us what you need. Get a compatible PC build with transparent pricing and expert-backed recommendations.
        </p>
        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href="/build" className="btn-primary !px-7 !py-3 text-base">Build My PC</Link>
          <Link href="/builder" className="btn-ghost !px-7 !py-3 text-base">Pick Parts Yourself</Link>
          <Link href="/components" className="btn-ghost !px-7 !py-3 text-base">Explore Components</Link>
        </div>
        <ul className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-muted">
          {PROMISES.map(([icon, text]) => <li key={text} className="flex items-center gap-2"><Icon name={icon} className="h-4 w-4 text-accent" />{text}</li>)}
        </ul>
        <nav className="mx-auto mt-14 grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Browse components by type">
          {PARTS.map(([id, label]) => (
            <Link key={id} href={`/components?category=${id}`} className="card card-hover group !p-3">
              <PartArt category={id} className="mx-auto h-20 w-full transition duration-200 group-hover:scale-110" />
              <span className="mt-1 block text-sm font-medium group-hover:text-accent">{label}</span>
            </Link>
          ))}
        </nav>
      </section>

      <section className="py-16">
        <h2 className="h2 text-center">Three steps. <span className="gradient-text">That’s it.</span></h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-3">
          {STEPS.map(([n, t, d]) => (
            <div key={n} className="card card-hover"><div className="step-dot"><span className="sr-only">Step </span>{n}</div><h3 className="mt-4 text-xl font-semibold">{t}</h3><p className="mt-2 text-muted">{d}</p></div>
          ))}
        </div>
      </section>

      <section className="py-16">
        <h2 className="h2 text-center">Why <span className="gradient-text">SmartPC_Advisor?</span></h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(([icon, t, d]) => (
            <div key={t} className="card card-hover"><span className="icon-badge"><Icon name={icon} /></span><h3 className="mt-4 font-semibold">{t}</h3><p className="mt-2 text-sm text-muted">{d}</p></div>
          ))}
        </div>
      </section>

      <section className="py-16">
        <h2 className="h2 text-center">Questions</h2>
        <div className="mx-auto mt-8 max-w-2xl space-y-3">
          {FAQ.map(([q, a]) => (
            <details key={q} className="card group !px-5 !py-4 open:!border-accent/50">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium [&::-webkit-details-marker]:hidden">{q}<span aria-hidden className="text-xl text-accent transition group-open:rotate-45">+</span></summary>
              <p className="mt-3 text-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="rounded-3xl bg-gradient-to-br from-accent to-accent2 px-6 py-12 text-center text-on-accent shadow-lift sm:py-16">
        <h2 className="h2">Build smarter. Spend better.</h2>
        <p className="mx-auto mt-3 max-w-md opacity-90">Start with a budget. Leave with a PC you can explain to anyone.</p>
        <Link href="/build" className="btn mt-7 bg-card !px-7 !py-3 text-base text-ink hover:brightness-105">Start my build</Link>
      </section>
    </>
  );
}
