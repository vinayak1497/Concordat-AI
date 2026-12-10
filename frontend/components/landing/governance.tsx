"use client";

import {
  Bot,
  Braces,
  ChartNoAxesCombined,
  Check,
  FileSearch,
  History,
  KeyRound,
  Layers3,
  LockKeyhole,
  RefreshCw,
  ShieldCheck,
  UserRoundCheck,
  X,
} from "lucide-react";
import { Reveal, SectionHeading } from "./primitives";

const capabilities = [
  {
    icon: UserRoundCheck,
    title: "Maker-checker approvals",
    body: "A proposed correction needs an independent authorized checker. Proposers cannot approve their own change.",
  },
  {
    icon: FileSearch,
    title: "Evidence-grounded explanations",
    body: "Every explanation points back to source fields, the applied rule and the calculated difference.",
  },
  {
    icon: KeyRound,
    title: "Role-based access",
    body: "Analyst, operations manager and administrator permissions are enforced server-side on every request.",
  },
  {
    icon: LockKeyhole,
    title: "Private document storage",
    body: "Original documents stay in private storage. Access uses short-lived signed links and desk checks.",
  },
  {
    icon: Braces,
    title: "Deterministic validation",
    body: "Mandatory terms are compared with exact decimal arithmetic. A model score cannot alter the result.",
  },
  {
    icon: Layers3,
    title: "Versioned trade records",
    body: "Source snapshots, reviewed terms and proposed revisions keep their version and original evidence.",
  },
  {
    icon: History,
    title: "Traceable audit history",
    body: "Case actions, approvals, returns, corrections and rematches are written as audit events.",
  },
  {
    icon: Bot,
    title: "Controlled AI actions",
    body: "The model can explain and suggest a verification step. It has no financial write tool or approval authority.",
  },
  {
    icon: RefreshCw,
    title: "Continuous learning",
    body: "A corrected counterparty alias only becomes reusable after a manager explicitly approves the mapping.",
  },
  {
    icon: ChartNoAxesCombined,
    title: "Explainable risk scoring",
    body: "Impact, urgency, counterparty and severity are visible inputs, not an opaque priority number.",
  },
];

export default function Governance() {
  return (
    <section id="governance" className="lp-section" aria-labelledby="governance-title">
      <div className="lp-container">
        <SectionHeading
          number="08"
          label="Governance"
          title={<span id="governance-title">Intelligence with accountability.</span>}
          description="Automation should make the desk faster without making the decision opaque. These controls are built into the workflow."
        />

        <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {capabilities.map((item, index) => {
            const Icon = item.icon;
            return (
              <Reveal key={item.title} delay={(index % 5) * 0.04 + Math.floor(index / 5) * 0.05} y={20} className="h-full">
                <article className="group flex h-full flex-col rounded-[18px] border border-black/[0.05] dark:border-white/[0.05] bg-[#f7f7f7] dark:bg-night-raised p-4 transition-colors duration-300 hover:border-black/[0.08] dark:hover:border-white/[0.08] hover:bg-white dark:hover:bg-night-card">
                  <span className="grid h-8 w-8 place-items-center rounded-[10px] border border-black/[0.05] dark:border-white/[0.05] bg-white dark:bg-night-card text-[#0066ff] dark:text-night-blue shadow-[0_1px_2px_rgba(20,20,20,0.04)]">
                    <Icon className="h-3.5 w-3.5" strokeWidth={1.9} />
                  </span>
                  <h3 className="mt-3 text-[12px] font-medium leading-[1.3] tracking-[-0.015em] text-[#262626] dark:text-night-ink">{item.title}</h3>
                  <p className="mt-1.5 text-[10.5px] leading-[1.5] text-[#8a8a8a] dark:text-night-muted">{item.body}</p>
                </article>
              </Reveal>
            );
          })}
        </div>

        <Reveal delay={0.15} y={20} className="mt-6">
          <div className="grid overflow-hidden rounded-[24px] border border-black/[0.05] dark:border-white/[0.05] bg-white dark:bg-night-card lg:grid-cols-[1.02fr_1fr]">
            <div className="flex flex-col justify-center gap-3 p-5 sm:p-7">
              <span className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-[#0d7a3b] dark:text-night-green">
                <ShieldCheck className="h-3.5 w-3.5" /> The boundary
              </span>
              <h3 className="max-w-[430px] text-[22px] font-medium leading-[1.15] tracking-[-0.035em] text-[#141414] dark:text-night-ink">
                The AI explains and suggests. People decide.
              </h3>
              <p className="max-w-[430px] text-[12px] leading-[1.6] text-[#8a8a8a] dark:text-night-muted">
                Concordat Intelligence reads a controlled list of discrepant fields. It never approves a change, writes financial terms or bypasses the same matching rules every other record follows.
              </p>
            </div>
            <div className="grid gap-2 border-t border-black/[0.05] dark:border-white/[0.05] bg-[#f7f7f7] dark:bg-night-raised p-5 sm:p-7 lg:border-l lg:border-t-0">
              <div>
                <p className="text-[8px] font-semibold uppercase tracking-[0.1em] text-[#9a9a9a] dark:text-night-muted">Can</p>
                <div className="mt-2 space-y-1.5">
                  {["Explain a calculated difference", "Suggest a verification step", "Summarize the attached evidence", "Route the case to a reviewer"].map((item) => (
                    <div key={item} className="flex items-center gap-1.5 text-[11px] text-[#4a4a4a] dark:text-night-body">
                      <span className="grid h-3.5 w-3.5 place-items-center rounded-full bg-[#e7f6ee] dark:bg-night-green-soft text-[#12a150] dark:text-night-green"><Check className="h-2 w-2" strokeWidth={4} /></span>
                      {item}
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-2 border-t border-black/[0.06] dark:border-white/[0.06] pt-3">
                <p className="text-[8px] font-semibold uppercase tracking-[0.1em] text-[#9a9a9a] dark:text-night-muted">Cannot</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {["Approve corrections", "Write financial terms", "Override matching", "Delete audit events"].map((item) => (
                    <span key={item} className="inline-flex items-center gap-1 rounded-full border border-black/[0.06] dark:border-white/[0.06] bg-white dark:bg-night-card px-2 py-1 text-[9px] text-[#7a7a7a] dark:text-night-body">
                      <X className="h-2.5 w-2.5 text-[#b0b0b0] dark:text-night-muted" /> {item}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
