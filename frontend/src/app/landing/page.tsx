import type { Metadata } from "next";
import Link from "next/link";
import { Host_Grotesk } from "next/font/google";
import LandingHeader from "./LandingHeader";
import "./landing.css";

const host = Host_Grotesk({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-host", display: "swap" });

export const metadata: Metadata = {
  title: "SmartPC_Advisor — Your perfect PC starts here",
  description: "Choose your budget and workload. Get a compatible PC build with transparent pricing and a reason for every part.",
};

const MAKERS = ["AMD", "Intel", "NVIDIA", "Corsair", "Kingston", "Gigabyte"];

const STEPS = [
  ["Set your budget", "Type an amount in Taka or drag the slider. If it is not enough, we say so and show the shortfall."],
  ["Pick your purpose", "Gaming, programming, editing, office or general use. Everything else is optional."],
  ["Review your build", "See the parts, the total, the power estimate and why each part was chosen. Swap anything."],
];

const FAQ = [
  ["Are the prices live?", "No. Every price is a recorded value with its source and the date it was recorded, and old prices carry a warning. We never call a recorded price live."],
  ["Where do specifications come from?", "From manufacturer sources, reviewed by an administrator before a part can be recommended. Each component page lists its data and references."],
  ["What does “Not fully verified” mean?", "No conflict was found, but a needed specification is missing, for example a graphics card’s length. We will not claim compatibility we cannot check."],
  ["Is the recommendation AI?", "No. It is a rule-based engine, so the same budget, purpose and catalog always give the same result, and every score can be explained."],
  ["Can I take a build to a shop?", "Yes. Export a PDF with the parts, specifications, compatibility results, power estimate, score breakdown, sources and price dates, or share a read-only link."],
  ["What if my budget is too low?", "We never quietly exceed it. You will see the cheapest valid build, the shortfall and which parts cost the most."],
];

function Mock({ children, label, url = "SmartPC_Advisor" }: { children: React.ReactNode; label: string; url?: string }) {
  return (
    <div className="frame" role="img" aria-label={label}>
      <div className="bar"><i /><i /><i /><div className="url">{url}</div></div>
      {children}
    </div>
  );
}

export default function Landing() {
  return (
    <div className={`lp ${host.variable}`}>
      <a href="#main" className="skip">Skip to content</a>
      <LandingHeader />
      <main id="main">
        {/* HERO */}
        <section className="hero">
          <div className="wrap">
            <div>
              <div className="eyebrow"><span>New</span>Every price shows the date it was recorded</div>
              <h1>Your perfect PC<br />starts here.</h1>
              <p className="lede">Choose your budget. Tell us what you need. Get a compatible build with transparent pricing and a reason for every part.</p>
              <div className="cta">
                <Link href="/build" className="btn p">Build My PC</Link>
                <Link href="/components" className="btn s">Explore components</Link>
              </div>
              <p className="trust">Free to use · No sign-up · Specs and prices always show their source</p>
              <dl className="nums" style={{ margin: "64px 0 0" }}>
                <div><b>3</b><span>steps from budget to build</span></div>
                <div><b>15</b><span>compatibility rules checked</span></div>
                <div><b>8</b><span>part categories covered</span></div>
              </dl>
            </div>
            <figure>
              <Mock label="SmartPC_Advisor build page showing a gaming build with its parts, total price and compatibility status" url="SmartPC_Advisor · Build">
                <div className="app">
                  <div className="tag">Best Overall Value + Best Performance</div>
                  <h3 style={{ marginTop: 2 }}>Gaming build</h3>
                  <div className="stats">
                    <div className="stat"><small>Total</small><b>৳147,900</b></div>
                    <div className="stat"><small>Left of ৳150,000</small><b>৳2,100</b></div>
                    <div className="stat"><small>Est. power</small><b>494 W</b></div>
                    <div className="stat"><small>Compatibility</small><span className="badge">Not verified</span></div>
                  </div>
                  <div className="rows">
                    <div className="row"><small>CPU</small><span>Intel Core i5-14600K</span><b>৳36,500</b></div>
                    <div className="row"><small>GPU</small><span>AMD Radeon RX 7800 XT</span><b>৳72,000</b></div>
                    <div className="row"><small>Motherboard</small><span>Gigabyte B760M DS3H DDR4</span><b>৳13,000</b></div>
                    <div className="row"><small>RAM</small><span>Corsair Vengeance LPX 32GB DDR4-3200</span><b>৳7,500</b></div>
                    <div className="row"><small>Storage</small><span>Kingston NV2 1TB NVMe</span><b>৳5,800</b></div>
                  </div>
                  <div className="note">Demo catalog: prices are placeholders, not retailer prices.</div>
                </div>
              </Mock>
              <figcaption className="cap">Real build page from the demo catalog. Nothing is staged: “Not verified” means a needed spec is missing.</figcaption>
            </figure>
          </div>
        </section>

        {/* LOGO CLOUD */}
        <section className="logos" aria-label="Manufacturers">
          <div className="wrap">
            <p>Specifications come from manufacturer sources</p>
            <ul>{MAKERS.map((m) => <li key={m}>{m}</li>)}</ul>
            <p className="small" style={{ textAlign: "center", marginTop: 16 }}>Brand names shown as text to name sources; no endorsement implied.</p>
          </div>
        </section>

        {/* FEATURES */}
        <section className="band" id="features" style={{ paddingBottom: 0 }}>
          <div className="wrap">
            <div className="sec-head"><div className="kicker">Why it is different</div><h2>Compatibility you can check, not just trust.</h2></div>

            <div className="feat">
              <div className="ft">
                <h3 style={{ fontSize: 28, letterSpacing: "-.02em" }}>Missing data is never treated as “fine”.</h3>
                <p>Sockets, memory, clearances, connectors and power are checked on the server. When a spec is missing, the build says so instead of showing a green tick.</p>
                <ul><li>Four honest states: verified, warnings, not verified, incompatible</li><li>Incompatible builds are never recommended</li><li>Every message names the parts involved</li></ul>
              </div>
              <div className="panel"><div className="in" role="img" aria-label="Example compatibility findings">
                <div className="find"><span className="chip ok">ok</span><span>Both use socket LGA1700.</span></div>
                <div className="find"><span className="chip ok">ok</span><span>DDR4 DIMM matches the board.</span></div>
                <div className="find"><span className="chip ok">ok</span><span>PSU provides the GPU’s required power connectors.</span></div>
                <div className="find"><span className="chip unk">unknown</span><span>Cannot verify: missing data (gpu_length).</span></div>
              </div></div>
            </div>

            <div className="feat flip">
              <div className="ft">
                <h3 style={{ fontSize: 28, letterSpacing: "-.02em" }}>A score you can take apart.</h3>
                <p>Workload fit 45%, value 30%, budget use 15% and upgrade potential 10%. Spending more never raises the budget score once you pass 90%.</p>
                <ul><li>Weights are adjustable by an administrator and versioned</li><li>Performance figures are spec-based estimates, labelled as such</li><li>Same inputs, same catalog, same result</li></ul>
              </div>
              <div className="panel"><div className="in" role="img" aria-label="Example score breakdown">
                <div className="small" style={{ marginBottom: 14 }}>Example: ৳80,000 gaming build, demo catalog</div>
                <div className="bars">
                  {[["Workload suitability · 45%", 59], ["Value for money · 30%", 100], ["Budget utilisation · 15%", 100], ["Upgrade potential · 10%", 55]].map(([l, v]) => (
                    <div key={l as string}><div className="h"><span>{l}</span><em>{v}/100</em></div><div className="track"><i style={{ width: `${v}%` }} /></div></div>
                  ))}
                </div>
              </div></div>
            </div>

            <div className="feat">
              <div className="ft">
                <h3 style={{ fontSize: 28, letterSpacing: "-.02em" }}>Change a part. See what changes.</h3>
                <p>Swap any component and watch price, power, score and compatibility update at once. Don’t like it? Undo. Your original build stays exactly as it was.</p>
                <ul><li>Shows the difference against the original</li><li>Warns if a swap goes over budget</li><li>Share or export the result as a PDF</li></ul>
              </div>
              <div className="panel"><div className="in" role="img" aria-label="Example swap result">
                <div className="swap"><span>RX 7800 XT</span><span aria-hidden>→</span><b style={{ fontWeight: 500 }}>RTX 4060 Ti 8GB</b></div>
                <dl className="diff" style={{ margin: 0 }}>
                  <dt>Price</dt><dd className="g">−৳17,000</dd>
                  <dt>Power</dt><dd className="g">−103 W</dd>
                  <dt>Overall score</dt><dd className="b">−11.2</dd>
                  <dt>Upgrade potential</dt><dd className="g">+13.0</dd>
                  <dt>Compatibility</dt><dd>Not verified</dd>
                </dl>
                <div className="small" style={{ marginTop: 14 }}>Example from the demo catalog.</div>
              </div></div>
            </div>
          </div>
        </section>

        {/* PROCESS */}
        <section className="band" id="process">
          <div className="wrap">
            <div className="sec-head"><div className="kicker">How it works</div><h2>Three steps. No jargon required.</h2></div>
            <ol className="proc">
              {STEPS.map(([t, d], i) => (
                <li key={t} className="step"><div className="n">{i + 1}</div><h3>{t}</h3><p>{d}</p></li>
              ))}
            </ol>
          </div>
        </section>

        {/* TESTIMONIALS */}
        <section className="band" id="stories" style={{ paddingTop: 32 }}>
          <div className="wrap">
            <div className="sec-head"><div className="kicker">What people could say</div><h2>Built for first-time builders.</h2>
              <span className="fiction">Illustrative examples, not real customers</span></div>
            <div className="quotes">
              <figure className="q big">
                <blockquote>“I didn’t know what a socket was. It showed me why one board didn’t fit my processor, and then built something that did.”</blockquote>
                <figcaption className="who"><span className="av" aria-hidden>S</span><span>Student, first build<small>Illustrative</small></span></figcaption>
              </figure>
              <div className="side">
                <figure className="q"><blockquote>“The date next to every price saved me an argument at the shop.”</blockquote>
                  <figcaption className="who"><span className="av" aria-hidden>R</span><span>Freelance editor<small>Illustrative</small></span></figcaption></figure>
                <figure className="q"><blockquote>“Swapping the GPU and seeing the power draw change was the clearest explanation I’ve had.”</blockquote>
                  <figcaption className="who"><span className="av" aria-hidden>M</span><span>Developer, upgrading<small>Illustrative</small></span></figcaption></figure>
              </div>
            </div>
          </div>
        </section>

        {/* PRICING */}
        <section className="band" id="pricing" style={{ paddingTop: 32 }}>
          <div className="wrap">
            <div className="sec-head"><div className="kicker">Pricing</div><h2>Simple on purpose.</h2>
              <p className="lede">SmartPC_Advisor has no paid plans today. These cards are an illustrative layout, not an offer.</p></div>
            <div className="plans">
              {[
                { n: "Explore", p: "৳0", u: "", f: ["Browse every component", "See sources and price dates", "Read how scoring works"], c: "Explore components", h: "/components" },
                { n: "Build", p: "৳0", u: "", f: ["Three-step recommendations", "Swap parts and compare builds", "PDF report and share link"], c: "Build My PC", h: "/build", rec: true },
                { n: "Shop", p: "৳1,999", u: "/month", f: ["Verified catalog management", "Price recording with audit log", "Custom scoring weights"], c: "Administrator sign in", h: "/admin" },
              ].map((pl) => (
                <article key={pl.n} className={`plan${pl.rec ? " rec" : ""}`}>
                  <div className="top"><h3>{pl.n}</h3>{pl.rec && <span className="rb">Recommended</span>}</div>
                  <div className="price">{pl.p}<small>{pl.u}</small></div>
                  <ul>{pl.f.map((f) => <li key={f}>{f}</li>)}</ul>
                  <Link href={pl.h} className={`btn ${pl.rec ? "p" : "s"}`}>{pl.c}</Link>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="band" id="faq" style={{ paddingTop: 32 }}>
          <div className="wrap">
            <div className="faqgrid">
              <div className="sec-head"><div className="kicker">Questions</div><h2>Straight answers.</h2>
                <p className="lede">Open as many as you like. Still unsure? <Link href="/how-it-works" style={{ color: "var(--accent)", textDecoration: "underline" }}>Read how it works</Link>.</p></div>
              <div className="faq">{FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
            </div>
          </div>
        </section>

        {/* CLOSING */}
        <section className="close">
          <div className="wrap">
            <div className="box">
              <div><h2>Build smarter. Spend better.</h2><p>Start with a budget. Leave with a PC you can explain to anyone.</p></div>
              <div className="cta"><Link href="/build" className="btn inv-p">Build My PC</Link><Link href="/components" className="btn inv-s">Explore components</Link></div>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer>
        <div className="wrap">
          <div className="fgrid">
            <div>
              <Link href="/landing" className="logo"><i aria-hidden /><span>SmartPC<b>_</b>Advisor</span></Link>
              <p>A transparent, rule-based PC building advisor made for Bangladesh. Prices in BDT.</p>
              <div className="social"><a href="https://github.com/shimulshoishob/SmartPC_Advisor" aria-label="SmartPC_Advisor on GitHub" target="_blank" rel="noopener noreferrer">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.42-2.7 5.4-5.27 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" /></svg></a></div>
            </div>
            <div><h3>Product</h3><ul><li><Link href="/build">Build PC</Link></li><li><Link href="/components">Components</Link></li><li><Link href="/compare">Compare</Link></li></ul></div>
            <div><h3>Learn</h3><ul><li><Link href="/how-it-works">How it works</Link></li><li><Link href="/landing#faq">Questions</Link></li><li><Link href="/landing#pricing">Pricing</Link></li></ul></div>
            <div><h3>Project</h3><ul><li><Link href="/admin">Administrator sign in</Link></li><li><a href="https://github.com/shimulshoishob/SmartPC_Advisor" target="_blank" rel="noopener noreferrer">Source code</a></li></ul></div>
          </div>
          <div className="legal"><span>© 2026 SmartPC_Advisor</span><span>Prices are recorded values, not live prices. Demo data is labelled as such.</span></div>
        </div>
      </footer>
    </div>
  );
}
