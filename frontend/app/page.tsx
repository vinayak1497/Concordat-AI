import Link from "next/link";
import {
  ArrowRight,
  ScanText,
  GitCompareArrows,
  Waypoints,
  Flag,
  UserRoundCheck,
  History,
  ShieldCheck,
  LockKeyhole,
  FileSearch,
} from "lucide-react";
import Brand from "../components/Brand";
import Preview from "../components/Preview";
const features = [
  [
    ScanText,
    "Document intelligence",
    "Extract terms from confirmations and trace each field to its source.",
  ],
  [
    GitCompareArrows,
    "Multi-asset matching",
    "Identify the transaction, then compare the economics field by field.",
  ],
  [
    Waypoints,
    "Explainable investigation",
    "Inspect the evidence behind each discrepancy and suggested next step.",
  ],
  [
    Flag,
    "Risk prioritization",
    "Review disputed amounts, settlement deadlines and severity together.",
  ],
  [
    UserRoundCheck,
    "Independent approvals",
    "Route proposed corrections to a second person for review.",
  ],
  [
    History,
    "Audit history",
    "Follow each document, decision and rematch through its history.",
  ],
] as const;
export default function Home() {
  return (
    <main className="landing">
      <header className="nav">
        <Brand />
        <nav>
          <a href="#platform">Platform</a>
          <a href="#workflow">How it works</a>
          <a href="#capabilities">Capabilities</a>
          <a href="#security">Security</a>
        </nav>
        <div className="navcta">
          <Link href="/login">Log in</Link>
          <Link className="button dark" href="/register">
            Get started <ArrowRight size={15} />
          </Link>
        </div>
      </header>
      <section id="platform" className="hero">
        <div className="headline">
          <div className="productline">
            <span />
            Trade confirmation &amp; matching
          </div>
          <h1>
            Every trade.
            <br />
            Verified.
          </h1>
          <p>
            Bring internal trades and counterparty confirmations into one
            workspace. Find the difference, trace the evidence, and resolve it
            with confidence.
          </p>
          <div className="actions">
            <Link className="button blue" href="/register">
              Get started <ArrowRight size={17} />
            </Link>
            <a className="button outline" href="#workflow">
              Explore platform
            </a>
          </div>
        </div>
        <div className="previewstage">
          <Preview />
        </div>
      </section>
      <section id="workflow" className="workflow">
        <div className="sectionhead">
          <h2>From receipt to resolution.</h2>
          <p>One traceable confirmation lifecycle.</p>
        </div>
        <ol>
          {[
            ["Ingest", "Receive the source document."],
            ["Extract", "Normalize financial terms."],
            ["Identify", "Rank candidate trades."],
            ["Match", "Validate the economics."],
            ["Resolve", "Review and approve changes."],
          ].map(([a, b], i) => (
            <li key={a}>
              <span>{String(i + 1).padStart(2, "0")}</span>
              <h3>{a}</h3>
              <p>{b}</p>
            </li>
          ))}
        </ol>
      </section>
      <section id="capabilities" className="section">
        <div className="sectionhead">
          <h2>Inside the workbench.</h2>
        </div>
        <div className="features">
          {features.map(([Icon, title, desc]) => (
            <article key={title}>
              <Icon size={23} />
              <h3>{title}</h3>
              <p>{desc}</p>
            </article>
          ))}
        </div>
      </section>
      <section id="security" className="security">
        <div>
          <ShieldCheck size={31} />
          <h2>
            Independent decisions.
            <br />
            Shared evidence.
          </h2>
          <p>
            Verified identities and approved roles control access to the desk.
            Documents stay private, and each financial correction requires an
            independent reviewer.
          </p>
        </div>
        <dl>
          {[
            [
              "Trade operations analyst",
              "Review confirmations, investigate differences and propose resolutions.",
            ],
            [
              "Operations manager",
              "Monitor the desk, review risk and approve or return proposed changes.",
            ],
            [
              "Administrator",
              "Approve registrations, assign roles and inspect technical activity.",
            ],
          ].map(([a, b]) => (
            <div key={a}>
              <dt>{a}</dt>
              <dd>{b}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="last">
        <h2>Open your operations workspace.</h2>
        <Link className="button blue" href="/register">
          Request access <ArrowRight size={16} />
        </Link>
      </section>
      <footer>
        <Brand />
        <span>Trade confirmation &amp; matching</span>
        <Link href="/login">Workspace login</Link>
      </footer>
    </main>
  );
}
