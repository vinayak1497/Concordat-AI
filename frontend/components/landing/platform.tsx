"use client";

import {
  ArrowUpRight,
  Check,
  CircleAlert,
  Database,
  FileText,
  GitCompareArrows,
  Link2,
  ScanText,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { AppIcon, Reveal, SectionHeading } from "./primitives";
import { DataRow, MicroLabel, Status, WindowFrame } from "./chrome";

function ExtractionVisual() {
  return (
    <WindowFrame
      title="Extraction"
      icon={ScanText}
      actions={<Status tone="green" dot={false}>98.4% confidence</Status>}
    >
      <div className="grid grid-cols-[86px_1fr] gap-2.5 p-2.5">
        <div className="lp-document relative h-[118px] overflow-hidden rounded-lg border border-[#ececec] dark:border-night-line bg-[#fbfbfb] dark:bg-night-card p-2.5">
          <div className="flex items-center justify-between">
            <span className="h-1.5 w-7 rounded-full bg-[#d7e4ff] dark:bg-night-blue-soft" />
            <FileText className="h-3 w-3 text-[#0066ff] dark:text-night-blue" />
          </div>
          <div className="mt-2 space-y-1.5">
            <span className="block h-1 w-full rounded-full bg-[#e9e9e9] dark:bg-night-inset" />
            <span className="block h-1 w-4/5 rounded-full bg-[#e9e9e9] dark:bg-night-inset" />
            <span className="block h-1 w-full rounded-full bg-[#e9e9e9] dark:bg-night-inset" />
            <span className="block h-1 w-3/5 rounded-full bg-[#e9e9e9] dark:bg-night-inset" />
          </div>
          <div className="mt-2 rounded border border-[#cfe0ff] dark:border-night-line bg-[#eef4ff] dark:bg-night-blue-soft px-1.5 py-1">
            <span className="block h-1 w-10 rounded-full bg-[#a9c8ff] dark:bg-night-blue-soft" />
            <span className="mt-1 block h-1 w-7 rounded-full bg-[#c9dcff] dark:bg-night-blue-soft" />
          </div>
          <span className="lp-scan-line" />
        </div>
        <div className="space-y-1">
          {[
            ["Reference", "FX-1001"],
            ["Instrument", "FX Forward"],
            ["Buy", "USD 1,000,000"],
            ["Forward rate", "85.20"],
            ["Settlement", "12 Dec 2026"],
          ].map(([label, value], index) => (
            <div
              key={label}
              className="flex items-center justify-between gap-2 rounded-md border border-[#f0f0f0] dark:border-night-line px-2 py-[5px]"
            >
              <span className="text-[8px] text-[#9a9a9a] dark:text-night-muted">{label}</span>
              <span className="flex items-center gap-1 font-mono text-[8.5px] font-medium text-[#262626] dark:text-night-ink">
                {value}
                <Check className={`h-2.5 w-2.5 ${index < 4 ? "text-[#12a150] dark:text-night-green" : "text-[#c9c9c9] dark:text-night-muted"}`} strokeWidth={3} />
              </span>
            </div>
          ))}
        </div>
      </div>
      <div className="flex items-center justify-between border-t border-[#f2f2f2] dark:border-night-line px-3 py-2">
        <span className="flex items-center gap-1 text-[8px] text-[#8a8a8a] dark:text-night-muted">
          <Link2 className="h-2.5 w-2.5" /> Field evidence preserved
        </span>
        <span className="lp-mono text-[7.5px] text-[#b0b0b0] dark:text-night-muted">OCR · PDF</span>
      </div>
    </WindowFrame>
  );
}

function RecordsVisual() {
  return (
    <WindowFrame
      title="Trade record · FX-1001"
      icon={Database}
      actions={<Status tone="blue" dot={false}>Version 3</Status>}
    >
      <div className="p-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <MicroLabel>Canonical trade</MicroLabel>
            <p className="mt-1 text-[15px] font-medium tracking-[-0.03em] text-[#141414] dark:text-night-ink">USD / INR · 1,000,000</p>
          </div>
          <span className="grid h-8 w-8 place-items-center rounded-full bg-[#eaf2ff] dark:bg-night-blue-soft text-[#0066ff] dark:text-night-blue">
            <GitCompareArrows className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-2.5">
          <DataRow label="Internal reference" value="CITI-FX-1001" />
          <DataRow label="External reference" value="HSBC-FX-8902" />
          <DataRow label="Counterparty" value="HSBC" />
        </div>
        <div className="mt-2.5 rounded-lg border border-[#ededed] dark:border-night-line bg-[#fbfbfb] dark:bg-night-card p-2.5">
          <div className="flex items-center justify-between">
            <span className="lp-mono text-[8px] text-[#9a9a9a] dark:text-night-muted">Linked sources</span>
            <span className="lp-mono text-[8px] text-[#0066ff] dark:text-night-blue">3</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1">
            {["Confirmation.pdf", "SWIFT MT300", "Dealer email"].map((file) => (
              <span key={file} className="inline-flex items-center gap-1 rounded-md border border-[#e8e8e8] dark:border-night-line bg-white dark:bg-night-card px-1.5 py-1 text-[8px] text-[#5c5c5c] dark:text-night-body">
                <FileText className="h-2.5 w-2.5 text-[#8a8a8a] dark:text-night-muted" /> {file}
              </span>
            ))}
          </div>
        </div>
      </div>
    </WindowFrame>
  );
}

function MatchingVisual() {
  return (
    <WindowFrame
      title="Precision matching"
      icon={GitCompareArrows}
      actions={<Status tone="red" dot={false}>1 break</Status>}
    >
      <div className="p-2.5">
        <div className="grid grid-cols-[1fr_auto_auto] gap-2 border-b border-[#f2f2f2] dark:border-night-line pb-1.5 text-[7.5px] uppercase tracking-[0.08em] text-[#adadad] dark:text-night-muted">
          <span>Term</span>
          <span className="w-[58px] text-right">Internal</span>
          <span className="w-[58px] text-right">External</span>
        </div>
        {[
          ["Buy amount", "1,000,000", "1,000,000", false],
          ["Forward rate", "85.20", "85.45", true],
          ["Sell amount", "85.20M", "85.45M", true],
          ["Value date", "12 Dec", "12 Dec", false],
        ].map(([label, internal, external, bad]) => (
          <div key={String(label)} className="grid grid-cols-[1fr_auto_auto] gap-2 border-b border-[#f5f5f5] dark:border-night-line py-[6px] last:border-0">
            <span className="text-[8.5px] text-[#7a7a7a] dark:text-night-body">{label}</span>
            <span className="w-[58px] text-right font-mono text-[8.5px] text-[#262626] dark:text-night-ink">{internal}</span>
            <span className="flex w-[58px] items-center justify-end gap-1 font-mono text-[8.5px] text-[#262626] dark:text-night-ink">
              {external}
              {bad ? <CircleAlert className="h-2.5 w-2.5 text-[#e5484d] dark:text-night-red" /> : <Check className="h-2.5 w-2.5 text-[#12a150] dark:text-night-green" strokeWidth={3} />}
            </span>
          </div>
        ))}
        <div className="mt-2 flex items-center justify-between rounded-lg bg-[#fdecec] dark:bg-night-red-soft px-2.5 py-2">
          <div>
            <p className="text-[7.5px] uppercase tracking-[0.08em] text-[#a65356] dark:text-night-red">Disputed difference</p>
            <p className="mt-0.5 font-mono text-[12px] font-semibold text-[#b3262a] dark:text-night-red">₹2,50,000</p>
          </div>
          <span className="rounded-md bg-white/70 dark:bg-night-card/70 px-1.5 py-1 text-[7.5px] font-medium text-[#8f2024] dark:text-night-red">Rule v1 · 0 tolerance</span>
        </div>
      </div>
    </WindowFrame>
  );
}

function RiskVisual() {
  return (
    <WindowFrame
      title="Risk intelligence"
      icon={ShieldAlert}
      actions={<Status tone="red" dot={false}>Critical</Status>}
    >
      <div className="p-3">
        <div className="flex items-center gap-3">
          <div className="relative grid h-[72px] w-[72px] shrink-0 place-items-center">
            <svg viewBox="0 0 72 72" className="absolute inset-0 -rotate-90">
              <circle cx="36" cy="36" r="30" fill="none" stroke="#f1f1f1" strokeWidth="5" />
              <circle cx="36" cy="36" r="30" fill="none" stroke="#e5484d" strokeWidth="5" strokeLinecap="round" strokeDasharray="188.5" strokeDashoffset="30" />
            </svg>
            <div className="text-center">
              <span className="block text-[20px] font-semibold leading-none tracking-[-0.05em] text-[#141414] dark:text-night-ink">84</span>
              <span className="lp-mono mt-1 block text-[6.5px] text-[#9a9a9a] dark:text-night-muted">Risk score</span>
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <MicroLabel>Settlement deadline</MicroLabel>
            <p className="mt-1 font-mono text-[16px] font-medium tracking-[-0.04em] text-[#141414] dark:text-night-ink">18h 24m</p>
            <p className="mt-0.5 text-[8px] text-[#9a9a9a] dark:text-night-muted">12 Dec 2026 · 16:00 IST</p>
          </div>
        </div>
        <div className="mt-3 space-y-1">
          {[
            ["Impact", "100", "#e5484d"],
            ["Urgency", "70", "#f59e0b"],
            ["Counterparty", "50", "#9a9a9a"],
          ].map(([label, value, color]) => (
            <div key={label} className="flex items-center gap-2">
              <span className="w-14 text-[7.5px] text-[#8a8a8a] dark:text-night-muted">{label}</span>
              <span className="h-1 flex-1 overflow-hidden rounded-full bg-[#f1f1f1] dark:bg-night-raised">
                <span className="block h-full rounded-full" style={{ width: `${value}%`, background: color }} />
              </span>
              <span className="w-5 text-right font-mono text-[7.5px] text-[#7a7a7a] dark:text-night-body">{value}</span>
            </div>
          ))}
        </div>
        <div className="mt-2.5 flex items-center gap-1.5 rounded-md bg-[#fff4df] dark:bg-night-amber-soft px-2 py-1.5 text-[8px] text-[#8a5a05] dark:text-night-amber">
          <Sparkles className="h-2.5 w-2.5" /> SSI break → minimum critical priority
        </div>
      </div>
    </WindowFrame>
  );
}

const cards = [
  {
    step: "Intake",
    title: "Intelligent Extraction",
    description: "Turn confirmations, emails and scans into validated financial terms with evidence attached to every field.",
    icon: ScanText,
    visual: <ExtractionVisual />,
  },
  {
    step: "Record",
    title: "Connected Trade Records",
    description: "Keep the internal trade, external confirmation, revisions and source documents linked to one canonical record.",
    icon: Database,
    visual: <RecordsVisual />,
  },
  {
    step: "Compare",
    title: "Precision Matching",
    description: "Identify the right trade, then compare every mandatory term using exact decimal values and zero tolerance.",
    icon: GitCompareArrows,
    visual: <MatchingVisual />,
  },
  {
    step: "Prioritise",
    title: "Risk Intelligence",
    description: "Rank exceptions by financial impact, deadline urgency, counterparty and severity so the desk sees what matters first.",
    icon: ShieldAlert,
    visual: <RiskVisual />,
  },
];

export default function Platform() {
  return (
    <section id="platform" className="lp-section" aria-labelledby="platform-title">
      <div className="lp-container">
        <SectionHeading
          number="01"
          label="Platform"
          title={
            <span id="platform-title">
              Every Trade,
              <br />
              One Workspace.
            </span>
          }
          description="One shared record follows every confirmation from intake to approval, so the desk works from the same facts."
        />
        <div className="mt-12 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((card, index) => (
            <Reveal key={card.title} delay={index * 0.06} y={26} className="h-full">
              <article className="lp-platform-card h-full">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <MicroLabel>{card.step}</MicroLabel>
                      <h3 className="mt-2 max-w-[180px] text-[19px] font-medium leading-[1.15] tracking-[-0.03em] text-[#141414] dark:text-night-ink">
                        {card.title}
                      </h3>
                    </div>
                    <AppIcon icon={card.icon} size={36} radius={11} color="#eef4ff" foreground="#0066ff" className="shrink-0" />
                  </div>
                  <p className="mt-2.5 text-[12px] leading-[1.55] tracking-[-0.005em] text-[#7a7a7a] dark:text-night-body">
                    {card.description}
                  </p>
                </div>
                <div className="lp-platform-visual">{card.visual}</div>
              </article>
            </Reveal>
          ))}
        </div>
        <Reveal delay={0.15} className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[11px] text-[#9a9a9a] dark:text-night-muted">
          <span className="inline-flex items-center gap-1.5">
            <Check className="h-3 w-3 text-[#12a150] dark:text-night-green" strokeWidth={3} /> Deterministic validation
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Check className="h-3 w-3 text-[#12a150] dark:text-night-green" strokeWidth={3} /> Evidence kept with every revision
          </span>
          <a href="#tour" className="inline-flex items-center gap-1 font-medium text-[#141414] dark:text-night-ink transition-colors hover:text-[#0066ff] dark:hover:text-night-blue">
            See it on one trade <ArrowUpRight className="h-3 w-3" />
          </a>
        </Reveal>
      </div>
    </section>
  );
}
