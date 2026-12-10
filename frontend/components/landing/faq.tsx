"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Plus, ShieldCheck, Sparkles } from "lucide-react";
import { Eyebrow, Reveal } from "./primitives";
import { cn } from "../../lib/cn";

const faqs = [
  {
    q: "How does registration work?",
    a: "Create an account with your work email and verify the address. The registration then waits as pending until an administrator from your organization reviews it, assigns the appropriate role and approves access. Requesting a role does not grant it automatically.",
  },
  {
    q: "Who approves a financial correction?",
    a: "An authorized operations manager decides. The analyst proposes revised terms with the supporting evidence, and the maker cannot act as the checker. Concordat Intelligence can explain a difference and suggest a verification step, but it cannot approve a change or write financial terms.",
  },
  {
    q: "Which financial instruments are supported?",
    a: "FX Spot, FX Forward, FX Swap, Interest Rate Swap and Cash Equities. Each instrument has mandatory economics — for example, both FX legs and the rate, or the IRS fixed rate, floating benchmark, payer direction, frequency and day count — validated with exact decimal arithmetic.",
  },
  {
    q: "What documents can I upload?",
    a: "Digital PDFs, scanned PDFs and images with OCR, EML/MSG files and their attachments, CSV and Excel confirmations, JSON, plain narrative text and SWIFT MT300 within the documented field set. Missing mandatory terms or unsupported fields are routed to review rather than guessed. The original source and field evidence remain available.",
  },
  {
    q: "How does matching decide?",
    a: "Retrieval narrows the internal book to at most 64 candidates. A logistic model ranks identification using reference, instrument, counterparty, dates and economics. Once the gate passes, every mandatory term is compared independently using exact canonical values. Any break creates an exception; a high similarity score cannot change the financial result.",
  },
  {
    q: "What does the AI actually do?",
    a: "It receives a controlled list of discrepant schema fields and can return a possible cause and a verification step. The facts, calculations and original evidence stay in the application. The model has no financial write tool and no approval authority.",
  },
  {
    q: "How is access and data protected?",
    a: "Documents use private storage and short-lived signed URLs. Database tables use default-deny row-level security for browser clients, while the API checks identity, organization, desk and role server-side on every request. Audit events and executed snapshots reject updates or deletes by application workflows.",
  },
  {
    q: "Is this ready for production?",
    a: "This is a proof of concept. Before it handles real financial information it needs an independent security review, tenant lifecycle design, malware scanning, policy administration, observability, and backup and recovery testing. The landing page does not claim production certification.",
  },
];

export default function FAQ() {
  const [open, setOpen] = React.useState<number | null>(0);

  return (
    <section id="faq" className="lp-section bg-[#fbfbfb] dark:bg-night-card" aria-labelledby="faq-title">
      <div className="lp-container">
        <div className="grid gap-10 lg:grid-cols-[360px_minmax(0,1fr)] lg:gap-16">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <Reveal y={14}><Eyebrow number="10" label="FAQ" /></Reveal>
            <Reveal delay={0.05} y={18}>
              <h2 id="faq-title" className="lp-h2 mt-4 text-[#141414] dark:text-night-ink">
                Questions,
                <br />
                answered.
              </h2>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="mt-4 max-w-[330px] text-[15px] leading-[1.55] tracking-[-0.01em] text-[#8a8a8a] dark:text-night-muted">
                Registration, matching, instruments, documents and the limits of the AI. Still curious? Talk to us.
              </p>
            </Reveal>
            <Reveal delay={0.15}>
              <div className="mt-7 rounded-[20px] border border-black/[0.05] dark:border-white/[0.05] bg-white dark:bg-night-card p-4 shadow-[0_10px_30px_-24px_rgba(20,20,20,0.35)]">
                <div className="flex items-center gap-2">
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-[#eef4ff] dark:bg-night-blue-soft text-[#0066ff] dark:text-night-blue">
                    <Sparkles className="h-3.5 w-3.5" />
                  </span>
                  <div>
                    <p className="text-[11px] font-medium text-[#262626] dark:text-night-ink">Still have questions?</p>
                    <p className="text-[9px] text-[#a4a4a4] dark:text-night-muted">Ask about your post-trade workflow.</p>
                  </div>
                </div>
                <a href="#contact" className="mt-3 flex h-9 items-center justify-between rounded-full bg-[#141414] pl-4 pr-1.5 text-[11px] font-medium text-white transition-colors hover:bg-[#2b2b2b]">
                  Talk to us
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-white dark:bg-night-card text-[#141414] dark:text-night-ink"><ArrowUpRight className="h-3 w-3" /></span>
                </a>
                <p className="mt-2.5 flex items-center gap-1 text-[8px] text-[#a4a4a4] dark:text-night-muted">
                  <ShieldCheck className="h-2.5 w-2.5 text-[#12a150] dark:text-night-green" /> No sales sequence. No invented promises.
                </p>
              </div>
            </Reveal>
          </div>

          <div className="space-y-2">
            {faqs.map((item, index) => {
              const isOpen = open === index;
              return (
                <Reveal key={item.q} delay={Math.min(index * 0.03, 0.18)} y={12}>
                  <div className="lp-faq-item" data-open={isOpen}>
                    <button
                      type="button"
                      className="lp-faq-trigger"
                      aria-expanded={isOpen}
                      aria-controls={`faq-answer-${index}`}
                      id={`faq-question-${index}`}
                      onClick={() => setOpen(isOpen ? null : index)}
                    >
                      <span className="pr-2">{item.q}</span>
                      <span className="lp-faq-icon" aria-hidden="true">
                        <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
                      </span>
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen ? (
                        <motion.div
                          key="answer"
                          id={`faq-answer-${index}`}
                          role="region"
                          aria-labelledby={`faq-question-${index}`}
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden"
                        >
                          <p className={cn("px-5 pb-5 pr-12 text-[12.5px] leading-[1.65] text-[#7a7a7a] dark:text-night-body")}>{item.a}</p>
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
