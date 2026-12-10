"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  Check,
  CircleAlert,
  Clock3,
  Database,
  FileScan,
  FileText,
  GitCompareArrows,
  History,
  Inbox,
  LockKeyhole,
  ScanText,
  ShieldCheck,
  Sparkles,
  UserRoundCheck,
} from "lucide-react";
import { cn } from "../../lib/cn";
import { SectionHeading } from "./primitives";
import { DataRow, MicroLabel, Status } from "./chrome";

const ease = [0.22, 1, 0.36, 1] as const;

const stages = [
  {
    id: "ingest",
    label: "Ingest",
    title: "Receive the source",
    description: "Broker Confirmation.pdf arrives from HSBC. Signature checks, hash dedupe and private storage run before a processing job is queued.",
    icon: Inbox,
  },
  {
    id: "extract",
    label: "Extract",
    title: "Normalize the terms",
    description: "The FX Forward terms are normalized into the canonical schema. Each field keeps its page and text evidence.",
    icon: ScanText,
  },
  {
    id: "match",
    label: "Match",
    title: "Compare the economics",
    description: "The record is identified as FX-1001 and compared term by term. The 0.25 rate difference creates a ₹2,50,000 break.",
    icon: GitCompareArrows,
  },
  {
    id: "investigate",
    label: "Investigate",
    title: "Explain the difference",
    description: "The case is prioritized by impact and settlement deadline. Concordat separates verified facts from a possible cause.",
    icon: Sparkles,
  },
  {
    id: "resolve",
    label: "Resolve",
    title: "Approve and rematch",
    description: "A corrected confirmation is proposed, independently approved by a manager, then rematched. The audit trail remains.",
    icon: ShieldCheck,
  },
] as const;

function StageHeader({ active }: { active: (typeof stages)[number] }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#f0f0f0] px-4 py-3.5 sm:px-5">
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 grid h-8 w-8 place-items-center rounded-[9px] bg-[#eef4ff] text-[#0066ff]">
          <active.icon className="h-4 w-4" />
        </span>
        <div>
          <p className="text-[12px] font-medium leading-4 tracking-[-0.01em] text-[#141414]">{active.title}</p>
          <p className="mt-0.5 max-w-[540px] text-[10px] leading-4 text-[#8a8a8a]">{active.description}</p>
        </div>
      </div>
      <span className="lp-mono rounded-full border border-[#ededed] bg-white px-2 py-1 text-[8px] text-[#8a8a8a]">FX-1001</span>
    </div>
  );
}

function IngestStage() {
  return (
    <div className="grid gap-3 p-4 sm:grid-cols-[1.05fr_0.95fr] sm:p-5">
      <div className="rounded-[14px] border border-[#ededed] bg-white p-3">
        <div className="flex items-center justify-between">
          <MicroLabel>Received</MicroLabel>
          <Status tone="green">2 sources</Status>
        </div>
        <div className="mt-2 space-y-1.5">
          {[
            ["Broker Confirmation.pdf", "HSBC · 2.4 MB", "Stored", true],
            ["SWIFT MT300.txt", "Booking party B", "Queued", true],
            ["Dealer Conversation.txt", "Narrative · review", "Held", false],
          ].map(([name, meta, status, ok]) => (
            <div key={String(name)} className="flex items-center gap-2.5 rounded-lg border border-[#f0f0f0] px-2.5 py-2">
              <span className="grid h-7 w-7 place-items-center rounded-md bg-[#fbfbfb] text-[#6e6e6e]">
                {String(name).endsWith(".pdf") ? <FileText className="h-3 w-3" /> : String(name).endsWith(".txt") ? <FileScan className="h-3 w-3" /> : <FileText className="h-3 w-3" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[9px] font-medium text-[#3f3f3f]">{name}</p>
                <p className="truncate text-[7px] text-[#adadad]">{meta}</p>
              </div>
              <Status tone={ok ? (status === "Stored" ? "green" : "blue") : "amber"}>{status}</Status>
            </div>
          ))}
        </div>
        <div className="mt-2.5 flex items-center gap-2 rounded-lg border border-dashed border-[#dedede] px-3 py-2.5 text-[8px] text-[#a4a4a4]">
          <Inbox className="h-3 w-3" /> Drop a confirmation or email attachment
        </div>
      </div>

      <div className="rounded-[14px] border border-[#ededed] bg-white p-3">
        <MicroLabel>Processing checks</MicroLabel>
        <div className="mt-2 space-y-0">
          {[
            ["File signature verified", "PDF · accepted", "done"],
            ["SHA-256 hash deduplicated", "No duplicate in org", "done"],
            ["Private object stored", "Short-lived signed URL", "done"],
            ["Transactional job queued", "Desk 01 · pending", "active"],
            ["Extraction", "Waiting for worker", "muted"],
          ].map(([label, meta, state], index, all) => (
            <div key={String(label)} className="relative flex gap-2.5 pb-3 last:pb-0">
              {index < all.length - 1 ? <span className="absolute left-[7px] top-4 h-full w-px bg-[#efefef]" /> : null}
              <span
                className={cn(
                  "relative z-[1] mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full",
                  state === "done" ? "bg-[#12a150] text-white" : state === "active" ? "bg-[#0066ff] text-white" : "border border-[#dedede] bg-white",
                )}
              >
                {state === "done" ? <Check className="h-2 w-2" strokeWidth={4} /> : null}
                {state === "active" ? <span className="h-1 w-1 rounded-full bg-white" /> : null}
              </span>
              <div>
                <p className={cn("text-[9px] font-medium leading-4", state === "muted" ? "text-[#b0b0b0]" : "text-[#3f3f3f]")}>{label}</p>
                <p className="text-[7.5px] leading-3 text-[#adadad]">{meta}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="sm:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] bg-[#f7f7f7] px-3 py-2">
          <span className="flex items-center gap-1.5 text-[8.5px] text-[#7a7a7a]">
            <LockKeyhole className="h-3 w-3 text-[#0066ff]" /> Original source remains private and independently available.
          </span>
          <span className="font-mono text-[7.5px] text-[#b0b0b0]">ingest → queue → worker</span>
        </div>
      </div>
    </div>
  );
}

function ExtractStage() {
  return (
    <div className="grid gap-3 p-4 sm:grid-cols-[0.9fr_1.1fr] sm:p-5">
      <div className="lp-document relative overflow-hidden rounded-[14px] border border-[#ededed] bg-[#fbfbfb] p-3">
        <div className="flex items-center justify-between border-b border-[#ececec] pb-2">
          <span className="flex items-center gap-1.5 text-[9px] font-medium text-[#3f3f3f]">
            <FileText className="h-3 w-3 text-[#0066ff]" /> Broker Confirmation.pdf
          </span>
          <span className="lp-mono text-[7px] text-[#12a150]">Page 1 / 2</span>
        </div>
        <div className="mt-3 space-y-2">
          {[92, 70, 84, 58, 88, 74, 94, 62, 80].map((width, index) => (
            <span key={index} className="block h-1.5 rounded-full bg-[#e9e9e9]" style={{ width: `${width}%` }} />
          ))}
          <div className="rounded border border-[#cfe0ff] bg-[#eef4ff] px-2 py-1.5">
            <span className="block h-1.5 w-20 rounded-full bg-[#9fc2ff]" />
            <span className="mt-1 block h-1.5 w-12 rounded-full bg-[#c2d8ff]" />
          </div>
          <span className="block h-1.5 w-2/3 rounded-full bg-[#e9e9e9]" />
          <span className="block h-1.5 w-1/2 rounded-full bg-[#e9e9e9]" />
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-[#ececec] pt-2">
          <span className="flex items-center gap-1 text-[7.5px] text-[#9a9a9a]"><ScanText className="h-2.5 w-2.5" /> OCR normalized</span>
          <span className="lp-mono text-[7px] text-[#12a150]">98.4%</span>
        </div>
        <span className="lp-scan-line" />
      </div>

      <div className="rounded-[14px] border border-[#ededed] bg-white p-3">
        <div className="flex items-center justify-between">
          <MicroLabel>Extracted terms</MicroLabel>
          <Status tone="green" dot={false}>Schema valid</Status>
        </div>
        <div className="mt-1.5">
          {[
            ["Reference", "FX-1001", "Header · p.1"],
            ["Instrument", "FX Forward", "Product · p.1"],
            ["Buy amount", "1,000,000 USD", "Amount · p.1"],
            ["Sell amount", "85,200,000 INR", "Amount · p.1"],
            ["Forward rate", "85.20", "Rate · p.1"],
            ["Value date", "12 Dec 2026", "Dates · p.2"],
            ["Settlement", "14 Dec 2026", "Dates · p.2"],
          ].map(([label, value, evidence]) => (
            <div key={label} className="flex items-center justify-between gap-2 border-b border-[#f4f4f4] py-[5px] last:border-0">
              <div className="min-w-0">
                <p className="text-[8px] leading-3 text-[#8a8a8a]">{label}</p>
                <p className="truncate font-mono text-[8.5px] font-medium leading-3 text-[#262626]">{value}</p>
              </div>
              <span className="flex shrink-0 items-center gap-0.5 text-[7px] text-[#a4a4a4]">
                <FileText className="h-2 w-2" /> {evidence}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-2 flex items-center gap-1.5 rounded-md bg-[#e7f6ee] px-2 py-1.5 text-[7.5px] font-medium text-[#0d7a3b]">
          <Database className="h-2.5 w-2.5" /> Canonical record stored with field evidence
        </div>
      </div>
    </div>
  );
}

function MatchStage() {
  return (
    <div className="grid gap-3 p-4 sm:grid-cols-[1.2fr_0.8fr] sm:p-5">
      <div className="rounded-[14px] border border-[#ededed] bg-white p-3">
        <div className="flex items-center justify-between">
          <MicroLabel>Financial comparison</MicroLabel>
          <span className="lp-mono text-[7.5px] text-[#12a150]">Rule v1 · 0 tolerance</span>
        </div>
        <div className="mt-2 grid grid-cols-[1fr_68px_68px] gap-1 border-b border-[#f1f1f1] pb-1 text-[7px] uppercase tracking-[0.08em] text-[#adadad]">
          <span>Term</span><span className="text-right">Internal</span><span className="text-right">External</span>
        </div>
        {[
          ["Buy amount", "1,000,000", "1,000,000", true],
          ["Sell amount", "85.20M", "85.45M", false],
          ["Forward rate", "85.20", "85.45", false],
          ["Value date", "12 Dec", "12 Dec", true],
          ["Instrument", "FX Fwd", "FX Fwd", true],
          ["Counterparty", "HSBC", "HSBC", true],
        ].map(([label, internal, external, ok]) => (
          <div key={String(label)} className="grid grid-cols-[1fr_68px_68px] items-center gap-1 border-b border-[#f6f6f6] py-[6px] last:border-0">
            <span className="text-[8.5px] text-[#7a7a7a]">{label}</span>
            <span className="text-right font-mono text-[8.5px] text-[#262626]">{internal}</span>
            <span className={cn("flex items-center justify-end gap-1 text-right font-mono text-[8.5px]", ok ? "text-[#262626]" : "text-[#b3262a]")}>
              {external}
              {ok ? <Check className="h-2.5 w-2.5 text-[#12a150]" strokeWidth={3} /> : <CircleAlert className="h-2.5 w-2.5 text-[#e5484d]" />}
            </span>
          </div>
        ))}
        <div className="mt-2 flex items-center justify-between rounded-lg bg-[#fdecec] px-2.5 py-2">
          <span className="text-[8px] font-medium text-[#8f2024]">2 breaks · disputed difference</span>
          <span className="font-mono text-[11px] font-semibold text-[#b3262a]">₹2,50,000</span>
        </div>
      </div>

      <div className="space-y-2">
        <div className="rounded-[14px] border border-[#ededed] bg-white p-3 text-center">
          <MicroLabel>Identification score</MicroLabel>
          <div className="relative mx-auto mt-2 grid h-[92px] w-[92px] place-items-center">
            <svg viewBox="0 0 92 92" className="absolute inset-0 -rotate-90">
              <circle cx="46" cy="46" r="39" fill="none" stroke="#f1f1f1" strokeWidth="6" />
              <circle cx="46" cy="46" r="39" fill="none" stroke="#0066ff" strokeWidth="6" strokeLinecap="round" strokeDasharray="245" strokeDashoffset="9" />
            </svg>
            <span className="font-mono text-[22px] font-semibold tracking-[-0.05em] text-[#141414]">96.4</span>
          </div>
          <p className="mt-1 text-[7.5px] leading-3 text-[#9a9a9a]">Gate passed · 0.95 floor, 0.10 margin</p>
        </div>
        <div className="rounded-[14px] border border-[#ededed] bg-white p-3">
          <MicroLabel>Outcome</MicroLabel>
          <div className="mt-2 flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-[#fdecec] text-[#b3262a]"><CircleAlert className="h-4 w-4" /></span>
            <div>
              <p className="text-[10px] font-medium text-[#141414]">Exception</p>
              <p className="text-[7.5px] text-[#9a9a9a]">Case FX-1001 created</p>
            </div>
          </div>
          <p className="mt-2 border-t border-[#f2f2f2] pt-2 text-[7.5px] leading-3 text-[#9a9a9a]">A high similarity score cannot override the exact financial comparison.</p>
        </div>
      </div>
    </div>
  );
}

function InvestigateStage() {
  return (
    <div className="p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-[#ededed] bg-white px-3 py-2.5">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-[9px] bg-[#fff4df] text-[#a66200]"><Sparkles className="h-4 w-4" /></span>
          <div>
            <p className="text-[11px] font-medium text-[#141414]">Case FX-1001 · Investigation</p>
            <p className="text-[8px] text-[#9a9a9a]">Assigned to Trade Operations Analyst · priority critical</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <Status tone="red">Risk 84</Status>
          <Status tone="amber"><Clock3 className="h-2.5 w-2.5" /> 18h 24m</Status>
        </div>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr]">
        <div className="rounded-[14px] border border-[#e8f2ea] bg-white p-3">
          <p className="flex items-center gap-1.5 text-[8px] font-semibold uppercase tracking-[0.08em] text-[#0d7a3b]"><ShieldCheck className="h-3 w-3" /> What the records show</p>
          <p className="mt-2 text-[10px] leading-[1.5] text-[#4a4a4a]">
            The internal record books USD 1,000,000 at 85.20. The external confirmation states 85.45. The exact difference is ₹2,50,000.
          </p>
          <div className="mt-2.5 space-y-1">
            <DataRow label="Evidence" value="Broker Confirmation.pdf · p.1" />
            <DataRow label="Applied rule" value="Rule v1 · zero tolerance" />
            <DataRow label="Identification" value="96.4 similarity" />
          </div>
        </div>
        <div className="rounded-[14px] border border-dashed border-[#eccf9a] bg-[#fffaf1] p-3">
          <div className="flex items-center justify-between">
            <p className="flex items-center gap-1.5 text-[8px] font-semibold uppercase tracking-[0.08em] text-[#a66200]"><CircleAlert className="h-3 w-3" /> Possible cause</p>
            <span className="rounded-full bg-white/80 px-1.5 py-0.5 text-[7px] font-medium text-[#a66200]">Unverified</span>
          </div>
          <p className="mt-2 text-[10px] leading-[1.5] text-[#6f4a10]">
            The counterparty may have used a stale quote or a different quote convention. This is a hypothesis, not a finding.
          </p>
          <div className="mt-2.5 rounded-md bg-white/70 px-2 py-1.5">
            <p className="text-[7px] uppercase tracking-[0.08em] text-[#b08a4c]">Verification step</p>
            <p className="mt-0.5 text-[8.5px] text-[#6f4a10]">Ask the counterparty for a corrected confirmation.</p>
          </div>
          <div className="mt-2 flex items-center gap-1 text-[8px] font-medium text-[#0052d9]"><ArrowRight className="h-2.5 w-2.5" /> Request clarification</div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[12px] bg-[#f7f7f7] px-3 py-2">
        <span className="flex items-center gap-1.5 text-[8px] text-[#7a7a7a]"><UserRoundCheck className="h-3 w-3 text-[#0066ff]" /> Analyst proposes. Operations Manager decides.</span>
        <span className="font-mono text-[7.5px] text-[#b0b0b0]">No financial write from AI</span>
      </div>
    </div>
  );
}

function ResolveStage() {
  return (
    <div className="grid gap-3 p-4 sm:grid-cols-[1.05fr_0.95fr] sm:p-5">
      <div className="rounded-[14px] border border-[#ededed] bg-white p-3">
        <div className="flex items-center justify-between">
          <MicroLabel>Proposed revision · v3</MicroLabel>
          <Status tone="blue" dot={false}>Maker-checker</Status>
        </div>
        <div className="mt-2 space-y-1.5">
          {[
            ["Forward rate", "85.45", "85.20"],
            ["Sell amount", "85,450,000", "85,200,000"],
          ].map(([field, before, after]) => (
            <div key={field} className="rounded-lg border border-[#f0f0f0] p-2">
              <p className="text-[7.5px] text-[#9a9a9a]">{field}</p>
              <div className="mt-1 flex items-center gap-2 font-mono text-[9px]">
                <span className="text-[#b3262a] line-through decoration-[#e5484d]/40">{before}</span>
                <ArrowRight className="h-2.5 w-2.5 text-[#c0c0c0]" />
                <span className="font-medium text-[#0d7a3b]">{after}</span>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-2 rounded-lg bg-[#f7f7f7] px-2.5 py-2 text-[8px] leading-4 text-[#7a7a7a]">
          Reason: counterparty applied an incorrect rate; corrected confirmation received.
        </div>
        <div className="mt-2 flex items-center gap-2">
          <span className="grid h-6 w-6 place-items-center rounded-full bg-[#0066ff] font-mono text-[7px] font-semibold text-white">AR</span>
          <div>
            <p className="text-[8px] font-medium text-[#3f3f3f]">Proposed by analyst</p>
            <p className="text-[7px] text-[#adadad]">10:12 IST · revision 3</p>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <div className="rounded-[14px] border border-[#ededed] bg-white p-3">
          <MicroLabel>Independent approval</MicroLabel>
          <div className="mt-2 rounded-lg border border-[#e8e8e8] p-2.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[8.5px] font-medium text-[#3f3f3f]"><ShieldCheck className="h-3 w-3 text-[#0066ff]" /> Operations Manager</span>
              <Status tone="green">Approved</Status>
            </div>
            <p className="mt-1 text-[7.5px] leading-3 text-[#9a9a9a]">Evidence reviewed. Proposer is not the checker.</p>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-[7.5px] text-[#0d7a3b]"><Check className="h-2.5 w-2.5" strokeWidth={3} /> Approved and rematched</div>
        </div>

        <div className="rounded-[14px] border border-[#e8f2ea] bg-[#f3faf5] p-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-medium text-[#0d7a3b]">Matched</span>
            <span className="font-mono text-[8px] text-[#7aa58d]">FX-1001 · v3</span>
          </div>
          <div className="mt-2 space-y-1.5">
            {[
              ["Rematch every mandatory term", "passed"],
              ["Original document preserved", "retained"],
              ["Audit event written", "recorded"],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between text-[7.5px]">
                <span className="text-[#5c7f6b]">{label}</span>
                <span className="font-mono text-[#0d7a3b]">{value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-[12px] bg-[#f7f7f7] px-3 py-2">
          <History className="h-3 w-3 text-[#8a8a8a]" />
          <span className="text-[7.5px] text-[#7a7a7a]">Every state change remains in the audit history.</span>
        </div>
      </div>
    </div>
  );
}

const panels: Record<(typeof stages)[number]["id"], React.ReactNode> = {
  ingest: <IngestStage />,
  extract: <ExtractStage />,
  match: <MatchStage />,
  investigate: <InvestigateStage />,
  resolve: <ResolveStage />,
};

export default function Tour() {
  const [active, setActive] = React.useState<(typeof stages)[number]["id"]>("ingest");
  const stage = stages.find((item) => item.id === active) ?? stages[0];

  return (
    <section id="tour" className="lp-section" aria-labelledby="tour-title">
      <div className="lp-container">
        <SectionHeading
          number="06"
          label="Product tour"
          title={<span id="tour-title">From confirmation to resolution.</span>}
          description="Follow FX-1001 through five stages of the same synthetic trade story. No hand-offs, no lost evidence."
        />

        <div className="mt-12 grid gap-4 lg:grid-cols-[204px_minmax(0,1fr)] lg:gap-6">
          <div
            role="tablist"
            aria-label="Product tour stages"
            className="-mx-5 flex gap-1 overflow-x-auto px-5 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0 lg:pb-0 [&::-webkit-scrollbar]:hidden"
          >
            {stages.map((item, index) => {
              const selected = item.id === active;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  id={`tour-tab-${item.id}`}
                  aria-selected={selected}
                  aria-controls={`tour-panel-${item.id}`}
                  onClick={() => setActive(item.id)}
                  data-active={selected}
                  className="lp-tour-tab group flex min-w-[128px] items-center gap-2.5 whitespace-nowrap lg:w-full"
                >
                  <span className={cn("font-mono text-[9px]", selected ? "text-[#0066ff]" : "text-[#b0b0b0]")}>
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="flex-1">{item.label}</span>
                  {selected ? <span className="h-1.5 w-1.5 rounded-full bg-[#0066ff]" /> : null}
                </button>
              );
            })}
            <div className="mt-auto hidden rounded-[14px] border border-black/[0.05] bg-[#f7f7f7] p-3.5 lg:block">
              <p className="text-[10px] font-medium text-[#3f3f3f]">One trade story</p>
              <p className="mt-1 text-[9px] leading-4 text-[#9a9a9a]">FX-1001 · USD/INR forward · USD 1,000,000 at 85.20.</p>
              <div className="mt-2.5 flex items-center gap-1.5 text-[8px] font-medium text-[#0052d9]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#0066ff]" /> Synthetic demonstration
              </div>
            </div>
          </div>

          <div
            className="lp-tour-panel"
            role="tabpanel"
            id={`tour-panel-${active}`}
            aria-labelledby={`tour-tab-${active}`}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={active}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.24, ease }}
                className="lp-tour-inner overflow-hidden"
              >
                <StageHeader active={stage} />
                {panels[active]}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
