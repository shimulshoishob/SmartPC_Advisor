import Link from "next/link";
import { Icon, type IconName } from "@/components/Icon";
import { DeskScene } from "@/components/DeskScene";
import { PartMosaic } from "@/components/PartMosaic";
import { FeatureFan } from "@/components/FeatureFan";
import { Reveal, ScrollScale } from "@/components/Reveal";

const STEPS = [
  ["Set a budget", "Enter an amount in Taka. If it is too low, you see the shortfall."],
  ["Choose a purpose", "Gaming, programming, editing, office or general use."],
  ["Review the build", "Parts, total price, power estimate and the reason for each choice."],
];
const FEATURES: [IconName, string, string][] = [
  ["wallet", "Fits your budget", "Builds never exceed it. When it is too low, we show the shortfall and the parts that cost the most."],
  ["shield", "Checked compatibility", "Sockets, memory, clearances, connectors and power are verified. Missing data is flagged, never assumed fine."],
  ["tag", "Dated prices", "Each price shows where and when it was recorded, and old prices carry a warning."],
  ["chart", "Scores you can inspect", "Workload fit, value, budget use and upgrade potential are scored and shown for every build."],
  ["swap", "Swap parts freely", "Replace a part and watch price, power, score and compatibility update."],
  ["share", "Share or print", "Export a PDF with sources and dates, or send a read-only link."],
];
const TINTS = ["#0071e3", "#34c759", "#ff9500", "#af52de", "#ff3b30", "#00b8d9"];
const FAQ = [
  ["Are the prices live?", "No. Prices are values recorded on the date shown, with their source. Old records show a warning."],
  ["Which stores do you use?", "Administrator-reviewed records and permitted imports. We do not scrape retailers."],
  ["What does “Not fully verified” mean?", "No conflict was found, but a needed specification (for example GPU length) is missing, so compatibility is not confirmed."],
  ["Do you use AI?", "No. A rule-based engine gives the same result for the same inputs and catalog."],
];

export default function Home() {
  return (
    <>
      <section className="mt-4 grid items-center gap-8 overflow-hidden rounded-3xl border border-line/60 bg-surface/70 px-6 py-10 backdrop-blur-sm sm:mt-6 sm:px-10 lg:grid-cols-2 lg:gap-12 lg:py-12">
        <div className="text-center lg:text-left">
          <h1 className="rise text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl">Build your PC<span className="text-accent">.</span></h1>
          <p className="rise mx-auto mt-3 max-w-md text-lg text-muted lg:mx-0" style={{ animationDelay: ".12s" }}>Pick a budget. Get compatible parts, dated prices and a score for every choice.</p>
          <div className="rise mt-6 flex flex-wrap items-center justify-center gap-3 lg:justify-start" style={{ animationDelay: ".24s" }}>
            <Link href="/build" className="btn-pill-fill !px-6 !py-2.5 !text-base">Build My PC</Link>
            <Link href="/builder" className="btn-pill-line !px-6 !py-2.5 !text-base">Pick parts yourself</Link>
          </div>
        </div>
        <ScrollScale className="mx-auto w-full max-w-md lg:max-w-lg"><DeskScene /></ScrollScale>
      </section>

      <section className="section overflow-hidden" aria-labelledby="fan-h">
        <h2 id="fan-h" className="text-center text-2xl font-semibold tracking-tight sm:text-3xl">Every choice, checked.</h2>
        <p className="mt-2 text-center text-muted">Budget, compatibility, score and power for every build.</p>
        <Reveal className="mt-6"><FeatureFan /></Reveal>
        <p className="meta mt-2 text-center">Example build, for illustration.</p>
      </section>

      <section aria-label="Browse by part" className="mt-1 pb-6 sm:pb-8"><PartMosaic /></section>

      <section className="section" aria-labelledby="steps-h">
        <h2 id="steps-h" className="text-center text-2xl font-semibold tracking-tight sm:text-3xl">Three steps</h2>
        <Reveal as="ol" className="stagger relative mt-8 grid gap-4 sm:grid-cols-3">
          {STEPS.map(([t, d], i) => (
            <li key={t} className="group relative flex flex-col items-center rounded-3xl bg-surface/80 px-6 py-8 text-center shadow-soft ring-1 ring-line/40 transition duration-300 hover:-translate-y-1 hover:shadow-lift">
              <span className="loop-ring grid h-14 w-14 place-items-center rounded-full bg-accent text-2xl font-semibold text-on-accent shadow-glow" style={{ animationDelay: `${i * .6}s` }}><span className="sr-only">Step </span>{i + 1}</span>
              <h3 className="mt-4 text-xl font-semibold">{t}</h3>
              <p className="mt-1.5 text-[15px] text-muted">{d}</p>
              {i < 2 && <Icon name="arrow" className="absolute -right-3.5 top-1/2 z-10 hidden h-6 w-6 -translate-y-1/2 rounded-full bg-page p-1 text-accent sm:block" />}
            </li>
          ))}
        </Reveal>
      </section>

      <section className="section" aria-labelledby="why-h">
        <h2 id="why-h" className="text-center text-2xl font-semibold tracking-tight sm:text-3xl">Why SmartPC_Advisor</h2>
        <Reveal className="stagger mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(([icon, t, d], i) => (
            <div key={t} className="flex flex-col items-center rounded-3xl bg-surface/80 px-6 py-8 text-center shadow-soft ring-1 ring-line/40 transition duration-300 hover:-translate-y-1 hover:shadow-lift">
              <span className="loop-bob" style={{ color: TINTS[i % TINTS.length], animationDelay: `${i * .45}s` }}><Icon name={icon} className="h-11 w-11" /></span>
              <h3 className="mt-4 text-lg font-semibold">{t}</h3>
              <p className="mt-1.5 text-[15px] text-muted">{d}</p>
            </div>
          ))}
        </Reveal>
      </section>

      <section className="section mx-auto max-w-4xl" aria-labelledby="faq-h">
        <h2 id="faq-h" className="text-center text-2xl font-semibold tracking-tight sm:text-3xl">Questions</h2>
        <Reveal className="mt-8 space-y-3">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group rounded-2xl bg-surface/80 px-6 py-4 ring-1 ring-line/40 transition open:bg-card open:shadow-soft open:ring-accent/40">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-medium [&::-webkit-details-marker]:hidden">{q}<Icon name="plus" className="h-5 w-5 shrink-0 text-accent transition group-open:rotate-45" /></summary>
              <p className="mt-2 text-muted">{a}</p>
            </details>
          ))}
        </Reveal>
      </section>

      <section className="mb-4 rounded-[28px] bg-surface/80 px-6 py-12 text-center ring-1 ring-line/40 sm:rounded-[36px]">
        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Ready to build?</h2>
        <p className="mt-2 text-lg text-muted">It takes three steps and a budget.</p>
        <Link href="/build" className="btn-pill-fill mt-6 !px-8 !py-3 !text-base">Build My PC <Icon name="arrow" className="h-5 w-5" /></Link>
      </section>
    </>
  );
}
