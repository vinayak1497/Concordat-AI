"use client";

import {
  ArrowUpRight,
  BadgeCheck,
  Braces,
  Check,
  CircleAlert,
  Clock3,
  Database,
  FileStack,
  FileText,
  GitCompareArrows,
  Layers3,
  LockKeyhole,
  ScanText,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserRoundCheck,
} from "lucide-react";
import { AppIcon, Reveal, SectionHeading } from "./primitives";
import { DataRow, MicroLabel, Status, WindowFrame } from "./chrome";

function CardHeading({
  icon,
  title,
  description,
  tone = "blue",
}: {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  title: string;
  description: string;
  tone?: "blue" | "green" | "violet" | "amber";
}) {
  const colors = {
    blue: ["#eef4ff", "#0066ff"],
    green: ["#e7f6ee", "#0d7a3b"],
    violet: ["#efedff", "#4b44d6"],
    amber: ["#fff4df", "#a66200"],
  } as const;
  const Icon = icon;
  return (
    <>
      <div className="flex items-center gap-2.5">
        <span className="grid h-8 w-8 place-items-center rounded-[10px]" style={{ background: colors[tone][0], color: colors[tone][1] }}>
          <Icon className="h-4 w-4" strokeWidth={1.9} />
        </span>
        <h3 className="text-[18px] font-medium tracking-[-0.03em] text-[#141414] dark:text-night-ink">{title}</h3>
      </div>
      <p className="mt-2.5 max-w-[420px] text-[12.5px] leading-[1.55] tracking-[-0.005em] text-[#7a7a7a] dark:text-night-body">
        {description}
      </p>
    </>
  );
}

function DocumentVisual() {
  return (
    <WindowFrame title="Document intelligence" icon={ScanText} actions={<Status tone="green" dot={false}>Schema validated</Status>}>
      <div className="grid grid-cols-[92px_1fr_130px] gap-2.5 p-2.5">
        <div className="rounded-lg border border-[#ededed] dark:border-night-line bg-[#fbfbfb] dark:bg-night-card p-2">
          <div className="flex items-center gap-1.5 text-[8px] font-medium text-[#5c5c5c] dark:text-night-body">
            <FileStack className="h-3 w-3 text-[#0066ff] dark:text-night-blue" /> Sources
          </div>
          <div className="mt-2 space-y-1">
            {["PDF", "Scan", "EML", "XLSX", "MT300"].map((type, index) => (
              <div key={type} className="flex items-center justify-between rounded border border-[#eeeeee] dark:border-night-line bg-white dark:bg-night-card px-1.5 py-1">
                <span className="font-mono text-[7.5px] text-[#5c5c5c] dark:text-night-body">{type}</span>
                <span className={`h-1 w-1 rounded-full ${index < 4 ? "bg-[#12a150]" : "bg-[#f59e0b]"}`} />
              </div>
            ))}
          </div>
        </div>
        <div className="lp-document relative overflow-hidden rounded-lg border border-[#ededed] dark:border-night-line bg-white dark:bg-night-card p-2.5">
          <div className="flex items-center justify-between border-b border-[#f2f2f2] dark:border-night-line pb-1.5">
            <span className="text-[8px] font-medium text-[#3f3f3f] dark:text-night-ink">Scanned Confirmation.pdf</span>
            <span className="lp-mono text-[7px] text-[#12a150] dark:text-night-green">OCR complete</span>
          </div>
          <div className="mt-2 grid grid-cols-[1fr_68px] gap-2">
            <div className="space-y-1.5">
              {[76, 100, 88, 64, 94, 72, 90].map((width, index) => (
                <span key={index} className="block h-1 rounded-full bg-[#ececec] dark:bg-night-inset" style={{ width: `${width}%` }} />
              ))}
              <div className="mt-1 rounded border border-[#f3d9ae] dark:border-night-line bg-[#fff8ec] dark:bg-night-amber-soft px-1.5 py-1">
                <span className="block h-1 w-12 rounded-full bg-[#ebc98e]" />
                <span className="mt-1 block h-1 w-8 rounded-full bg-[#f0d8b1] dark:bg-night-amber-soft" />
              </div>
            </div>
            <div className="space-y-1">
              {["Reference", "Rate", "Amount", "Dates"].map((label) => (
                <div key={label} className="rounded border border-[#cfe0ff] dark:border-night-line bg-[#f3f8ff] dark:bg-night-blue-soft px-1 py-0.5 text-[6.5px] text-[#3567c9] dark:text-night-blue">
                  {label}
                </div>
              ))}
            </div>
          </div>
          <span className="lp-scan-line" />
        </div>
        <div>
          <MicroLabel>Canonical terms</MicroLabel>
          <div className="mt-1.5">
            <DataRow label="Reference" value="FX-1001" />
            <DataRow label="Instrument" value="FX Fwd" />
            <DataRow label="Buy" value="1.00M USD" />
            <DataRow label="Rate" value="85.20" />
            <DataRow label="Value" value="12 Dec" />
          </div>
          <div className="mt-1 flex items-center gap-1 rounded-md bg-[#e7f6ee] dark:bg-night-green-soft px-1.5 py-1 text-[7px] font-medium text-[#0d7a3b] dark:text-night-green">
            <ShieldCheck className="h-2.5 w-2.5" /> Private storage
          </div>
        </div>
      </div>
    </WindowFrame>
  );
}

function MatchingVisual() {
  return (
    <WindowFrame title="Match result" icon={GitCompareArrows} actions={<Status tone="green" dot={false}>96.4 score</Status>}>
      <div className="p-2.5">
        <div className="flex items-center justify-between">
          <div>
            <MicroLabel>Identification</MicroLabel>
            <p className="mt-1 text-[13px] font-medium tracking-[-0.03em] text-[#141414] dark:text-night-ink">FX-1001 ↔ HSBC-FX-8902</p>
          </div>
          <div className="grid h-10 w-10 place-items-center rounded-full bg-[#eef4ff] dark:bg-night-blue-soft">
            <span className="font-mono text-[10px] font-semibold text-[#0052d9] dark:text-night-blue">96</span>
          </div>
        </div>
        <div className="mt-2.5 space-y-1">
          {[
            ["Reference", true],
            ["Instrument", true],
            ["Counterparty", true],
            ["Forward rate", false],
          ].map(([label, ok]) => (
            <div key={String(label)} className="flex items-center justify-between rounded-md border border-[#f0f0f0] dark:border-night-line px-2 py-[5px]">
              <span className="text-[8.5px] text-[#6e6e6e] dark:text-night-body">{label}</span>
              {ok ? (
                <span className="flex items-center gap-1 text-[7.5px] font-medium text-[#0d7a3b] dark:text-night-green"><Check className="h-2.5 w-2.5" strokeWidth={3} /> Match</span>
              ) : (
                <span className="flex items-center gap-1 text-[7.5px] font-medium text-[#b3262a] dark:text-night-red"><CircleAlert className="h-2.5 w-2.5" /> Break</span>
              )}
            </div>
          ))}
        </div>
        <p className="mt-2 text-[7.5px] leading-3 text-[#9a9a9a] dark:text-night-muted">A high score cannot change the financial comparison.</p>
      </div>
    </WindowFrame>
  );
}

function AssetsVisual() {
  return (
    <div className="mt-1 space-y-1.5">
      {[
        ["FX Spot", "Buy / sell · spot rate", "#0066ff"],
        ["FX Forward", "Buy / sell · forward rate", "#635bff"],
        ["FX Swap", "Near / far legs", "#12a150"],
        ["Interest Rate Swap", "Fixed / floating · day count", "#f59e0b"],
        ["Cash Equities", "Security · side · quantity", "#141414"],
      ].map(([name, meta, color], index) => (
        <div
          key={String(name)}
          className="flex items-center justify-between gap-2 rounded-lg border border-[#ededed] dark:border-night-line bg-white dark:bg-night-card px-2.5 py-2"
          style={{ transform: `translateX(${index * 2}px)` }}
        >
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
            <div>
              <p className="text-[9px] font-medium text-[#2b2b2b] dark:text-night-ink">{name}</p>
              <p className="text-[7px] text-[#a4a4a4] dark:text-night-muted">{meta}</p>
            </div>
          </div>
          <span className="lp-mono text-[6.5px] text-[#b0b0b0] dark:text-night-muted">Validated</span>
        </div>
      ))}
    </div>
  );
}

function RiskVisual() {
  return (
    <WindowFrame title="Priority queue" icon={ShieldAlert} actions={<Status tone="red" dot={false}>12 critical</Status>}>
      <div className="p-2">
        {[
          ["FX-1001", "SSI break", "84", "#e5484d"],
          ["IRS-2044", "Rate mismatch", "71", "#f59e0b"],
          ["EQ-8810", "Quantity", "58", "#f59e0b"],
        ].map(([ref, reason, score, color]) => (
          <div key={String(ref)} className="flex items-center gap-2 border-b border-[#f2f2f2] dark:border-night-line py-1.5 last:border-0">
            <span className="w-10 font-mono text-[8px] font-medium text-[#262626] dark:text-night-ink">{ref}</span>
            <span className="flex-1 truncate text-[7.5px] text-[#8a8a8a] dark:text-night-muted">{reason}</span>
            <span className="h-1 w-10 overflow-hidden rounded-full bg-[#f1f1f1] dark:bg-night-raised">
              <span className="block h-full rounded-full" style={{ width: `${score}%`, background: color }} />
            </span>
            <span className="w-4 text-right font-mono text-[7.5px] text-[#5c5c5c] dark:text-night-body">{score}</span>
          </div>
        ))}
        <div className="mt-1.5 flex items-center justify-between rounded-md bg-[#fbfbfb] dark:bg-night-card px-2 py-1.5">
          <span className="text-[7px] text-[#9a9a9a] dark:text-night-muted">Next deadline</span>
          <span className="font-mono text-[7.5px] font-medium text-[#b3262a] dark:text-night-red">18h 24m</span>
        </div>
      </div>
    </WindowFrame>
  );
}

function ExceptionVisual() {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <WindowFrame title="Exception · FX-1001" icon={CircleAlert} actions={<Status tone="red" dot={false}>Awaiting approval</Status>} className="flex min-h-0 flex-1 flex-col">
        <div className="flex min-h-0 flex-1 flex-col p-3">
          <div className="rounded-lg bg-[#fbfbfb] dark:bg-night-card p-2.5">
            <div className="flex items-center justify-between">
              <div>
                <MicroLabel>State</MicroLabel>
                <p className="mt-1 text-[12px] font-medium tracking-[-0.02em] text-[#141414] dark:text-night-ink">Pending approval</p>
              </div>
              <span className="rounded-md bg-[#fdecec] dark:bg-night-red-soft px-1.5 py-1 font-mono text-[8px] font-semibold text-[#b3262a] dark:text-night-red">₹2,50,000</span>
            </div>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-[#ededed] dark:bg-night-raised">
              <div className="h-full w-[72%] rounded-full bg-[#0066ff]" />
            </div>
            <div className="mt-1.5 flex justify-between text-[6.5px] text-[#a4a4a4] dark:text-night-muted">
              <span>Assigned</span><span>Investigate</span><span>Approval</span><span>Resolved</span>
            </div>
          </div>

          <div className="mt-2.5">
            <MicroLabel>Activity</MicroLabel>
            <div className="mt-1.5 space-y-0">
              {[
                ["Case created and assigned", "Analyst · 09:04", "done"],
                ["Counterparty clarification requested", "Outreach queued · 09:26", "done"],
                ["Corrected terms proposed", "Analyst · 10:12", "done"],
                ["Manager review", "Operations Manager · pending", "active"],
                ["Rematch and audit event", "Not started", "muted"],
              ].map(([label, meta, state], index, all) => (
                <div key={String(label)} className="relative flex gap-2 pb-2.5 last:pb-0">
                  {index < all.length - 1 ? <span className="absolute left-[6px] top-3 h-full w-px bg-[#ececec] dark:bg-night-inset" /> : null}
                  <span
                    className={`relative z-[1] mt-0.5 grid h-3 w-3 shrink-0 place-items-center rounded-full ${
                      state === "done" ? "bg-[#12a150] text-white" : state === "active" ? "bg-[#0066ff] text-white" : "border border-[#dedede] dark:border-night-line bg-white dark:bg-night-card"
                    }`}
                  >
                    {state === "done" ? <Check className="h-1.5 w-1.5" strokeWidth={4} /> : null}
                    {state === "active" ? <span className="h-1 w-1 rounded-full bg-white dark:bg-night-card" /> : null}
                  </span>
                  <span>
                    <span className={`block text-[8px] font-medium leading-3 ${state === "muted" ? "text-[#b0b0b0] dark:text-night-muted" : "text-[#3f3f3f] dark:text-night-ink"}`}>{label}</span>
                    <span className="block text-[7px] leading-3 text-[#adadad] dark:text-night-muted">{meta}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-auto rounded-lg border border-[#e5e5e5] dark:border-night-line bg-white dark:bg-night-card p-2">
            <div className="flex items-center gap-1.5 text-[7px] font-medium text-[#5c5c5c] dark:text-night-body">
              <UserRoundCheck className="h-2.5 w-2.5 text-[#0066ff] dark:text-night-blue" /> Independent review required
            </div>
            <p className="mt-1 text-[7px] leading-3 text-[#9a9a9a] dark:text-night-muted">
              The proposer cannot approve their own change. AI has no approval authority.
            </p>
          </div>
        </div>
      </WindowFrame>
    </div>
  );
}

function CopilotVisual() {
  return (
    <div className="grid gap-2 sm:grid-cols-[1fr_190px]">
      <WindowFrame title="Concordat Intelligence" icon={Sparkles} actions={<Status tone="blue" dot={false}>FX-1001</Status>}>
        <div className="p-2.5">
          <div className="ml-auto max-w-[82%] rounded-lg rounded-br-sm bg-[#f0f0f0] dark:bg-night-raised px-2.5 py-1.5 text-[9px] leading-4 text-[#3f3f3f] dark:text-night-ink">
            What changed on FX-1001, and what should we do next?
          </div>
          <div className="mt-2 rounded-lg border border-[#ededed] dark:border-night-line p-2">
            <div className="flex items-center gap-1 text-[7px] font-medium uppercase tracking-[0.08em] text-[#12a150] dark:text-night-green">
              <Database className="h-2.5 w-2.5" /> Facts from the record
            </div>
            <p className="mt-1 text-[8.5px] leading-4 text-[#4a4a4a] dark:text-night-body">
              Internal 85.20; external 85.45. Difference on USD 1,000,000 is ₹2,50,000.
            </p>
            <div className="mt-1.5 flex gap-1">
              {["Confirmation.pdf", "Trade FX-1001"].map((source) => (
                <span key={source} className="rounded border border-[#e8e8e8] dark:border-night-line bg-[#fbfbfb] dark:bg-night-card px-1 py-0.5 text-[6.5px] text-[#7a7a7a] dark:text-night-body">{source}</span>
              ))}
            </div>
          </div>
          <div className="mt-1.5 rounded-lg bg-[#fff4df] dark:bg-night-amber-soft px-2 py-1.5">
            <p className="text-[7px] font-medium uppercase tracking-[0.08em] text-[#a66200] dark:text-night-amber">Possible cause · unverified</p>
            <p className="mt-0.5 text-[8px] leading-4 text-[#7a4a00] dark:text-night-amber">A different quote convention may have been applied.</p>
          </div>
          <div className="mt-1.5 flex items-center gap-1 text-[8px] font-medium text-[#0052d9] dark:text-night-blue">
            <ArrowUpRight className="h-2.5 w-2.5" /> Request a corrected confirmation
          </div>
        </div>
      </WindowFrame>
      <div className="rounded-[16px] border border-[#ededed] dark:border-night-line bg-white dark:bg-night-card p-2.5">
        <div className="flex items-center gap-1.5">
          <LockKeyhole className="h-3 w-3 text-[#0066ff] dark:text-night-blue" />
          <span className="text-[8px] font-medium text-[#3f3f3f] dark:text-night-ink">Controlled by design</span>
        </div>
        <div className="mt-2 space-y-1.5">
          {[
            ["Reads", "Selected fields"],
            ["Writes", "No financial terms"],
            ["Approves", "Never"],
            ["Audit", "Every action"],
          ].map(([label, value]) => (
            <div key={label} className="rounded-md bg-[#fbfbfb] dark:bg-night-card px-2 py-1.5">
              <p className="text-[6.5px] uppercase tracking-[0.08em] text-[#adadad] dark:text-night-muted">{label}</p>
              <p className="mt-0.5 text-[8px] font-medium text-[#3f3f3f] dark:text-night-ink">{value}</p>
            </div>
          ))}
        </div>
        <div className="mt-2 flex items-center gap-1 text-[7px] text-[#12a150] dark:text-night-green">
          <BadgeCheck className="h-2.5 w-2.5" /> Evidence-grounded
        </div>
      </div>
    </div>
  );
}

export default function Suite() {
  return (
    <section id="capabilities" className="lp-section bg-[#fbfbfb] dark:bg-night-card" aria-labelledby="capabilities-title">
      <div className="lp-container">
        <div className="grid items-end gap-8 lg:grid-cols-[1fr_360px]">
          <SectionHeading
            number="02"
            label="Capabilities"
            align="left"
            title={
              <span id="capabilities-title">
                Everything you need
                <br />
                to bring trades into agreement.
              </span>
            }
          />
          <Reveal delay={0.1} className="lg:pb-1">
            <p className="max-w-[340px] text-[15px] leading-[1.55] tracking-[-0.01em] text-[#7a7a7a] dark:text-night-body lg:ml-auto">
              Six connected capabilities, one record. Start with the confirmation workflow and extend into risk, approvals and intelligence.
            </p>
            <a href="#tour" className="mt-3 inline-flex items-center gap-1 text-[12px] font-medium text-[#141414] dark:text-night-ink lg:float-right">
              See the workflow <ArrowUpRight className="h-3 w-3" />
            </a>
          </Reveal>
        </div>

        <div className="lp-bento mt-12">
          <Reveal className="lp-bento-wide" y={24}>
            <article className="lp-bento-card h-full">
              <CardHeading icon={ScanText} title="Document Intelligence" description="Digital PDFs, scans, emails, spreadsheets, JSON, narrative text and SWIFT MT300 become one validated record." />
              <div className="lp-bento-visual"><DocumentVisual /></div>
            </article>
          </Reveal>

          <Reveal className="lp-bento-third" delay={0.05} y={24}>
            <article className="lp-bento-card h-full">
              <CardHeading icon={GitCompareArrows} title="Intelligent Matching" description="Candidate ranking first, exact financial validation second." tone="violet" />
              <div className="lp-bento-visual"><MatchingVisual /></div>
            </article>
          </Reveal>

          <Reveal className="lp-bento-third" delay={0.1} y={24}>
            <article className="lp-bento-card h-full">
              <CardHeading icon={Layers3} title="Multi-Asset Support" description="FX, interest rate swaps and cash equities share one canonical schema." tone="green" />
              <div className="lp-bento-visual"><AssetsVisual /></div>
            </article>
          </Reveal>

          <Reveal className="lp-bento-third" delay={0.15} y={24}>
            <article className="lp-bento-card h-full">
              <CardHeading icon={ShieldAlert} title="Risk Prioritization" description="Impact, urgency, counterparty and severity determine what moves first." tone="amber" />
              <div className="lp-bento-visual"><RiskVisual /></div>
            </article>
          </Reveal>

          <Reveal className="lp-bento-tall" delay={0.1} y={24}>
            <article className="lp-bento-card h-full">
              <CardHeading icon={CircleAlert} title="Exception Management" description="A traceable case follows every break from assignment to independent approval and rematch." />
              <div className="lp-bento-visual"><ExceptionVisual /></div>
            </article>
          </Reveal>

          <Reveal className="lp-bento-wide" delay={0.2} y={24}>
            <article className="lp-bento-card h-full">
              <CardHeading icon={Sparkles} title="Concordat Intelligence" description="Grounded explanations separate what the records show from possible causes and recommended next steps." tone="green" />
              <div className="lp-bento-visual"><CopilotVisual /></div>
            </article>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
