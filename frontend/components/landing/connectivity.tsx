"use client";

import {
  ArrowUpRight,
  Check,
  FileScan,
  FileSpreadsheet,
  FileText,
  Landmark,
  Mail,
  MessageSquareText,
  ShieldCheck,
} from "lucide-react";
import { CtaLink, Eyebrow, Reveal } from "./primitives";
import { Status } from "./chrome";

const files = [
  { icon: FileText, name: "Broker Confirmation.pdf", meta: "PDF · 2.4 MB", status: "Extracted", tone: "green" as const, progress: 100 },
  { icon: Mail, name: "Counterparty Email.eml", meta: "EML + attachment", status: "Processing", tone: "blue" as const, progress: 64 },
  { icon: Landmark, name: "SWIFT MT300.txt", meta: "SWIFT · booking party B", status: "Validated", tone: "green" as const, progress: 100 },
  { icon: FileSpreadsheet, name: "Trade Records.xlsx", meta: "XLSX · 1 confirmation", status: "Matched", tone: "green" as const, progress: 100 },
  { icon: MessageSquareText, name: "Dealer Conversation.txt", meta: "Narrative text", status: "Review required", tone: "amber" as const, progress: 82 },
  { icon: FileScan, name: "Scanned Confirmation.pdf", meta: "OCR · page 1", status: "OCR completed", tone: "blue" as const, progress: 100 },
];

function TickerRow({ file }: { file: (typeof files)[number] }) {
  const Icon = file.icon;
  return (
    <div className="flex h-[58px] shrink-0 items-center gap-3 border-b border-[#f2f2f2] dark:border-night-line px-3.5">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[9px] border border-[#ededed] dark:border-night-line bg-[#fbfbfb] dark:bg-night-card text-[#5c5c5c] dark:text-night-body">
        <Icon className="h-3.5 w-3.5" strokeWidth={1.9} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-[10.5px] font-medium tracking-[-0.005em] text-[#3f3f3f] dark:text-night-ink">{file.name}</p>
          <Status tone={file.tone}>{file.status}</Status>
        </div>
        <div className="mt-1 flex items-center gap-2">
          <span className="h-[3px] flex-1 overflow-hidden rounded-full bg-[#f1f1f1] dark:bg-night-raised">
            <span
              className="block h-full rounded-full"
              style={{
                width: `${file.progress}%`,
                background: file.tone === "green" ? "#12a150" : file.tone === "blue" ? "#0066ff" : "#f59e0b",
              }}
            />
          </span>
          <span className="w-[86px] truncate text-right font-mono text-[7px] text-[#b0b0b0] dark:text-night-muted">{file.meta}</span>
        </div>
      </div>
    </div>
  );
}

export default function Connectivity() {
  return (
    <section id="connectivity" className="lp-section bg-[#fbfbfb] dark:bg-night-card" aria-labelledby="connectivity-title">
      <div className="lp-container">
        <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-16">
          <div>
            <Reveal y={14}>
              <Eyebrow number="05" label="Connectivity" />
            </Reveal>
            <Reveal delay={0.06} y={18}>
              <h2 id="connectivity-title" className="lp-h2 mt-4 max-w-[490px] text-[#141414] dark:text-night-ink">
                Different formats.
                <br />
                One financial language.
              </h2>
            </Reveal>
            <Reveal delay={0.12}>
              <p className="mt-5 max-w-[440px] text-[16.5px] leading-[1.6] tracking-[-0.012em] text-[#7a7a7a] dark:text-night-body">
                Bring in what the counterparty sent. Concordat adapts it, normalizes the economics and keeps the source attached.
              </p>
            </Reveal>

            <div className="mt-7 space-y-5">
              {[
                {
                  title: "Structured and unstructured intake",
                  body: "Digital PDFs, scans with OCR, EML/MSG attachments, CSV, Excel, JSON, narrative text and SWIFT MT300.",
                },
                {
                  title: "One instrument schema",
                  body: "Mandatory economics for FX Spot, Forward and Swap, Interest Rate Swaps and Cash Equities, validated with decimal arithmetic.",
                },
                {
                  title: "Source traceability",
                  body: "The original document, normalized values, field evidence and proposed revisions remain independently available.",
                },
              ].map((item, index) => (
                <Reveal key={item.title} delay={0.16 + index * 0.05} y={14}>
                  <div className="flex gap-3">
                    <span className="mt-0.5 grid h-[20px] w-[20px] shrink-0 place-items-center rounded-full bg-[#e7f6ee] dark:bg-night-green-soft text-[#12a150] dark:text-night-green">
                      <Check className="h-2.5 w-2.5" strokeWidth={3.5} />
                    </span>
                    <div>
                      <p className="text-[13px] font-medium tracking-[-0.01em] text-[#262626] dark:text-night-ink">{item.title}</p>
                      <p className="mt-0.5 max-w-[420px] text-[12px] leading-[1.55] text-[#8a8a8a] dark:text-night-muted">{item.body}</p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>

            <Reveal delay={0.32} className="mt-7">
              <CtaLink href="#tour" variant="primary">
                Explore Connectivity
              </CtaLink>
            </Reveal>
          </div>

          <Reveal delay={0.08} y={28}>
            <div className="relative">
              <div className="absolute -left-3 top-10 hidden w-[70%] rounded-[24px] border border-black/[0.04] dark:border-white/[0.04] bg-[#efefef] dark:bg-night-raised p-4 sm:block" aria-hidden="true" />
              <div className="relative overflow-hidden rounded-[26px] border border-black/[0.055] dark:border-white/[0.055] bg-white dark:bg-night-card shadow-[0_35px_80px_-55px_rgba(20,20,20,0.45)]">
                <div className="flex items-center justify-between border-b border-[#f0f0f0] dark:border-night-line px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="grid h-7 w-7 place-items-center rounded-[8px] bg-[#141414] text-[#ccff00]">
                      <ShieldCheck className="h-3.5 w-3.5" />
                    </span>
                    <div>
                      <p className="text-[11px] font-medium leading-4 text-[#141414] dark:text-night-ink">Intake queue</p>
                      <p className="lp-mono text-[8px] text-[#adadad] dark:text-night-muted">Private storage · desk 01</p>
                    </div>
                  </div>
                  <Status tone="green">Live</Status>
                </div>

                <div className="lp-ticker-viewport h-[292px] overflow-hidden">
                  <div className="lp-ticker-track">
                    {[0, 1].map((copy) => (
                      <div key={copy} aria-hidden={copy === 1}>
                        {files.map((file) => (
                          <TickerRow key={`${copy}-${file.name}`} file={file} />
                        ))}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border-t border-[#f0f0f0] dark:border-night-line bg-[#fbfbfb] dark:bg-night-card p-3">
                  <div className="rounded-[14px] border border-[#ededed] dark:border-night-line bg-white dark:bg-night-card p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="lp-mono text-[8px] text-[#adadad] dark:text-night-muted">Canonical output</p>
                        <p className="mt-1 text-[14px] font-medium tracking-[-0.03em] text-[#141414] dark:text-night-ink">FX-1001 · USD / INR</p>
                      </div>
                      <span className="rounded-md bg-[#eaf2ff] dark:bg-night-blue-soft px-2 py-1 font-mono text-[8px] font-semibold text-[#0052d9] dark:text-night-blue">1 record</span>
                    </div>
                    <div className="mt-2 grid grid-cols-3 gap-1.5">
                      {[
                        ["Instrument", "FX Forward"],
                        ["Buy", "USD 1,000,000"],
                        ["Rate", "85.20"],
                      ].map(([label, value]) => (
                        <div key={label} className="rounded-md bg-[#f7f7f7] dark:bg-night-raised px-2 py-1.5">
                          <p className="text-[6.5px] uppercase tracking-[0.08em] text-[#adadad] dark:text-night-muted">{label}</p>
                          <p className="mt-0.5 truncate font-mono text-[8px] font-medium text-[#3f3f3f] dark:text-night-ink">{value}</p>
                        </div>
                      ))}
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-1">
                      <span className="flex items-center gap-1 text-[7.5px] text-[#8a8a8a] dark:text-night-muted">
                        <ShieldCheck className="h-2.5 w-2.5 text-[#12a150] dark:text-night-green" /> Source links preserved
                      </span>
                      <a href="#tour" className="inline-flex items-center gap-1 text-[8px] font-medium text-[#0052d9] dark:text-night-blue">
                        Follow this trade <ArrowUpRight className="h-2.5 w-2.5" />
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
