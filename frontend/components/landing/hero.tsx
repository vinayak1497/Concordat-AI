"use client";

import * as React from "react";
import { motion } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  FileSearch,
  FileText,
  GitCompareArrows,
  Landmark,
  Mail,
  ScanText,
  ShieldCheck,
  Sparkles,
  Table2,
  UserRoundCheck,
  type LucideIcon,
} from "lucide-react";
import { cn } from "../../lib/cn";
import { AppIcon, CtaLink, StatusDot } from "./primitives";
import { DataRow, Delta, MiniButton, Status, WindowFrame } from "./chrome";

const ease = [0.22, 1, 0.36, 1] as const;

function Lanyard({
  icon,
  color,
  left,
  hang,
  delay = 0,
  size = 50,
}: {
  icon: LucideIcon;
  color: string;
  left: string;
  hang: number;
  delay?: number;
  size?: number;
}) {
  return (
    <div
      className="lp-lanyard"
      style={{ left, "--hang": `${hang}px`, animationDelay: `${delay}s` } as React.CSSProperties}
      aria-hidden="true"
    >
      <AppIcon icon={icon} color={color} size={size} radius={Math.round(size * 0.3)} />
    </div>
  );
}

function FolderCard({
  title,
  caption,
  accent,
  children,
  sheet,
}: {
  title: string;
  caption: string;
  accent: string;
  children: React.ReactNode;
  sheet: React.ReactNode;
}) {
  return (
    <div className="lp-folder-card group">
      <div className="lp-folder">
        <div className="lp-folder-sheet back">{sheet}</div>
        <div className="lp-folder-sheet front">{sheet}</div>
        <div className="lp-folder-body">
          <div className="flex h-full flex-col p-3.5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-medium text-[#4a4a4a] dark:text-night-body">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: accent }} />
                {title}
              </span>
              <span className="lp-mono text-[8px] text-[#b0b0b0] dark:text-night-muted">FX-1001</span>
            </div>
            <div className="min-h-0 flex-1">{children}</div>
          </div>
        </div>
      </div>
      <h3 className="text-[15px] font-medium tracking-[-0.02em] text-[#141414] dark:text-night-ink">{title}</h3>
      <p className="mt-1 max-w-[220px] text-[12px] leading-5 text-[#8a8a8a] dark:text-night-muted">{caption}</p>
    </div>
  );
}

function ExtractionPreview() {
  return (
    <div className="grid h-full grid-rows-[auto_1fr_auto] gap-2">
      <div className="flex items-center justify-between rounded-lg bg-[#f7f7f7] dark:bg-night-raised px-2 py-1.5">
        <span className="flex items-center gap-1.5 text-[8.5px] font-medium text-[#3f3f3f] dark:text-night-ink">
          <FileText className="h-3 w-3 text-[#0066ff] dark:text-night-blue" /> Broker Confirmation.pdf
        </span>
        <Status tone="green" dot={false}>98%</Status>
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        {[
          ["Reference", "FX-1001"],
          ["Instrument", "FX Forward"],
          ["Buy", "USD 1,000,000"],
          ["Rate", "85.20"],
        ].map(([label, value]) => (
          <div key={label} className="rounded-md border border-[#efefef] dark:border-night-line px-2 py-1.5">
            <p className="text-[7.5px] uppercase tracking-[0.08em] text-[#adadad] dark:text-night-muted">{label}</p>
            <p className="mt-0.5 font-mono text-[9px] font-medium text-[#262626] dark:text-night-ink">{value}</p>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-1.5 text-[8px] text-[#8a8a8a] dark:text-night-muted">
        <ScanText className="h-3 w-3 text-[#0066ff] dark:text-night-blue" /> Evidence stored for every field
      </div>
    </div>
  );
}

function MatchingPreview() {
  return (
    <div className="flex h-full flex-col gap-1.5">
      <div className="flex items-center justify-between text-[7.5px] uppercase tracking-[0.08em] text-[#adadad] dark:text-night-muted">
        <span>Term</span>
        <span className="flex gap-5"><span>Internal</span><span>External</span></span>
      </div>
      {[
        ["Buy amount", "1,000,000", "1,000,000", false],
        ["Forward rate", "85.20", "85.45", true],
        ["Sell amount", "85.20M", "85.45M", true],
      ].map(([label, internal, external, bad]) => (
        <div key={String(label)} className="flex items-center justify-between gap-2 border-t border-[#f1f1f1] dark:border-night-line py-1.5">
          <span className="text-[8.5px] text-[#6e6e6e] dark:text-night-body">{label}</span>
          <span className="flex items-center gap-2">
            <span className="font-mono text-[8.5px] text-[#262626] dark:text-night-ink">{internal}</span>
            <span className={cn("font-mono text-[8.5px]", bad ? "text-[#b3262a] dark:text-night-red" : "text-[#262626] dark:text-night-ink")}>{external}</span>
          </span>
        </div>
      ))}
      <div className="mt-auto flex items-center justify-between rounded-lg bg-[#fdecec] dark:bg-night-red-soft px-2 py-1.5">
        <span className="text-[8.5px] font-medium text-[#8f2024] dark:text-night-red">Break detected</span>
        <span className="font-mono text-[9px] font-semibold text-[#b3262a] dark:text-night-red">₹2,50,000</span>
      </div>
    </div>
  );
}

function InvestigationPreview() {
  return (
    <div className="flex h-full flex-col gap-1.5">
      <div className="ml-auto max-w-[88%] rounded-lg rounded-br-sm bg-[#f0f0f0] dark:bg-night-raised px-2 py-1.5 text-[8.5px] leading-4 text-[#3f3f3f] dark:text-night-ink">
        Why did FX-1001 break?
      </div>
      <div className="rounded-lg border border-[#ededed] dark:border-night-line px-2 py-1.5">
        <div className="flex items-center gap-1 text-[7.5px] font-medium uppercase tracking-[0.08em] text-[#8a8a8a] dark:text-night-muted">
          <ShieldCheck className="h-2.5 w-2.5 text-[#12a150] dark:text-night-green" /> What the records show
        </div>
        <p className="mt-1 text-[8.5px] leading-4 text-[#4a4a4a] dark:text-night-body">
          Internal 85.20 vs external 85.45. The difference on USD 1,000,000 is ₹2,50,000.
        </p>
      </div>
      <div className="rounded-lg bg-[#fff4df] dark:bg-night-amber-soft px-2 py-1.5">
        <p className="text-[7.5px] font-medium uppercase tracking-[0.08em] text-[#a66200] dark:text-night-amber">Possible cause · not verified</p>
        <p className="mt-0.5 text-[8.5px] leading-4 text-[#7a4a00] dark:text-night-amber">The counterparty may have used a stale quote.</p>
      </div>
      <div className="mt-auto flex items-center gap-1 text-[8px] font-medium text-[#0052d9] dark:text-night-blue">
        <Sparkles className="h-3 w-3" /> Request a corrected confirmation
      </div>
    </div>
  );
}

function ResolutionPreview() {
  return (
    <div className="flex h-full flex-col">
      {[
        ["Corrected terms proposed", "Analyst · 09:14", true],
        ["Manager approval requested", "Operations Manager", true],
        ["Approved and rematched", "Audit event written", false],
      ].map(([label, meta, done], index) => (
        <div key={String(label)} className="relative flex gap-2 pb-3 last:pb-0">
          {index < 2 ? <span className="absolute left-[7px] top-4 h-full w-px bg-[#e8e8e8] dark:bg-night-inset" /> : null}
          <span
            className={cn(
              "relative z-[1] mt-0.5 grid h-3.5 w-3.5 shrink-0 place-items-center rounded-full",
              done ? "bg-[#12a150] text-white" : "border border-[#d9d9d9] dark:border-night-line bg-white dark:bg-night-card",
            )}
          >
            {done ? <Check className="h-2 w-2" strokeWidth={3} /> : null}
          </span>
          <span>
            <span className="block text-[8.5px] font-medium leading-4 text-[#3f3f3f] dark:text-night-ink">{label}</span>
            <span className="block text-[7.5px] text-[#adadad] dark:text-night-muted">{meta}</span>
          </span>
        </div>
      ))}
      <div className="mt-auto flex items-center justify-between rounded-lg bg-[#e7f6ee] dark:bg-night-green-soft px-2 py-1.5">
        <span className="text-[8.5px] font-medium text-[#0d7a3b] dark:text-night-green">Matched</span>
        <span className="font-mono text-[8px] text-[#0d7a3b] dark:text-night-green">v3 · audit preserved</span>
      </div>
    </div>
  );
}

export default function Hero() {
  const line = (delay: number) => ({
    initial: { y: "112%" },
    animate: { y: 0 },
    transition: { duration: 0.9, delay, ease },
  });

  return (
    <section id="top" className="lp-hero" aria-labelledby="hero-title">
      <div className="lp-hero-glow" />
      <div className="absolute inset-x-0 top-0 z-[1] h-[720px] overflow-hidden" aria-hidden="true">
        <Lanyard icon={FileText} color="#0066ff" left="4%" hang={210} delay={0.2} />
        <Lanyard icon={Landmark} color="#141414" left="11.5%" hang={92} delay={0.8} size={44} />
        <Lanyard icon={Mail} color="#ff6b2c" left="24%" hang={300} delay={0.4} />
        <Lanyard icon={GitCompareArrows} color="#635bff" left="76%" hang={280} delay={0.6} size={46} />
        <Lanyard icon={Table2} color="#12a150" left="88.5%" hang={130} delay={0.3} />
        <Lanyard icon={Sparkles} color="#ccff00" left="95.5%" hang={240} delay={0.9} size={44} />
      </div>

      <div className="lp-container lp-hero-content">
        <div className="mx-auto flex w-fit flex-col items-center">
          <div className="relative h-[96px] w-px bg-gradient-to-b from-transparent via-black/10 to-black/20">
            <span className="absolute left-1/2 top-full h-3 w-px -translate-x-1/2 bg-black/20 dark:bg-white/20" />
          </div>
          <AppIcon icon={FileSearch} size={48} radius={15} color="#ffffff" foreground="#141414" className="!shadow-[0_10px_30px_-14px_rgba(20,20,20,0.3)] !border !border-black/[0.06] dark:border-white/[0.06]" />
        </div>

        <div className="mt-5 flex justify-center">
          <motion.a
            href="#tour"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15, ease }}
            className="group inline-flex items-center gap-2 rounded-full border border-black/[0.055] dark:border-white/[0.055] bg-white/80 dark:bg-night-card/80 py-1 pl-1 pr-3 text-[12px] font-medium tracking-[-0.005em] text-[#3f3f3f] dark:text-night-ink shadow-[0_8px_24px_-16px_rgba(20,20,20,0.4)] backdrop-blur transition-colors hover:bg-white dark:hover:bg-night-card"
          >
            <span className="inline-flex h-[24px] items-center gap-1.5 rounded-full bg-[#0066ff] px-2.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-white">
              New
              <span className="h-1.5 w-1.5 rounded-[2px] bg-[#ccff00]" />
            </span>
            You execute. Concordat matches &amp; confirms.
            <ArrowUpRight className="h-3 w-3 text-[#9a9a9a] dark:text-night-muted transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </motion.a>
        </div>

        <h1 id="hero-title" className="lp-hero-title lp-display mt-7 text-center">
          <span className="block overflow-hidden pb-1">
            <motion.span className="block" {...line(0.18)}>Every Trade.</motion.span>
          </span>
          <span className="block overflow-hidden pb-2">
            <motion.span className="block text-[#0066ff] dark:text-night-blue" {...line(0.28)}>in Concordat</motion.span>
          </span>
        </h1>

        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.45, ease }}
          className="lp-hero-sub mx-auto mt-6 w-full text-center text-[18px] leading-[1.5] tracking-[-0.015em]"
        >
          Intelligent trade confirmation, matching and exception resolution.
          All in one workspace.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.55, ease }}
          className="mt-8 flex flex-wrap items-center justify-center gap-2.5"
        >
          <CtaLink href="/register" variant="primary" size="lg">
            Start for free
          </CtaLink>
          <CtaLink href="#contact" variant="secondary" size="lg">
            Book a walkthrough
          </CtaLink>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 26 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.7, ease }}
          className="mt-16 grid grid-cols-2 gap-x-5 gap-y-9 sm:gap-x-7 lg:grid-cols-4 lg:gap-6"
        >
          <FolderCard
            title="Extraction"
            caption="Every document, understood."
            accent="#0066ff"
            sheet={
              <div className="grid gap-1">
                <div className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-[#0066ff]" /><span className="h-1.5 w-16 rounded-full bg-[#d9e5ff] dark:bg-night-blue-soft" /></div>
                <div className="h-1 w-full rounded-full bg-[#ededed] dark:bg-night-raised" />
                <div className="h-1 w-4/5 rounded-full bg-[#ededed] dark:bg-night-raised" />
                <div className="mt-1 grid grid-cols-2 gap-1"><div className="h-5 rounded bg-[#f4f4f4] dark:bg-night-raised" /><div className="h-5 rounded bg-[#f4f4f4] dark:bg-night-raised" /></div>
              </div>
            }
          >
            <ExtractionPreview />
          </FolderCard>

          <FolderCard
            title="Matching"
            caption="Every trade, compared."
            accent="#635bff"
            sheet={
              <div className="grid gap-1">
                <div className="flex items-center justify-between"><span className="h-1.5 w-12 rounded-full bg-[#dcd8ff] dark:bg-night-violet-soft" /><span className="h-1.5 w-7 rounded-full bg-[#ededed] dark:bg-night-raised" /></div>
                {[0, 1, 2].map((row) => (
                  <div key={row} className="flex items-center justify-between gap-2"><span className="h-1 w-9 rounded-full bg-[#ededed] dark:bg-night-raised" /><span className={`h-1 w-5 rounded-full ${row === 1 ? "bg-[#ffd0d1] dark:bg-night-red-soft" : "bg-[#e5e5e5] dark:bg-night-inset"}`} /></div>
                ))}
              </div>
            }
          >
            <MatchingPreview />
          </FolderCard>

          <FolderCard
            title="Investigation"
            caption="Every discrepancy, explained."
            accent="#f59e0b"
            sheet={
              <div className="grid gap-1">
                <div className="ml-auto h-5 w-16 rounded-lg rounded-br-sm bg-[#e8e8e8] dark:bg-night-inset" />
                <div className="h-6 w-full rounded-lg bg-[#f2f2f2] dark:bg-night-raised" />
                <div className="h-4 w-3/4 rounded-lg bg-[#fff0d4] dark:bg-night-amber-soft" />
              </div>
            }
          >
            <InvestigationPreview />
          </FolderCard>

          <FolderCard
            title="Resolution"
            caption="Every exception, accounted for."
            accent="#12a150"
            sheet={
              <div className="grid gap-1.5">
                {[0, 1, 2].map((row) => (
                  <div key={row} className="flex items-center gap-1.5">
                    <span className={`grid h-2.5 w-2.5 place-items-center rounded-full ${row < 2 ? "bg-[#bfead1] dark:bg-night-green-soft" : "border border-[#dedede] dark:border-night-line"}`} />
                    <span className={`h-1 rounded-full ${row < 2 ? "w-14 bg-[#d7f0e1] dark:bg-night-green-soft" : "w-10 bg-[#ededed] dark:bg-night-raised"}`} />
                  </div>
                ))}
                <div className="mt-1 h-4 rounded bg-[#e7f6ee] dark:bg-night-green-soft" />
              </div>
            }
          >
            <ResolutionPreview />
          </FolderCard>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.1, duration: 0.8 }}
          className="mt-12 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[11px] font-medium text-[#9a9a9a] dark:text-night-muted"
        >
          <span className="inline-flex items-center gap-1.5"><StatusDot /> FX Spot · Forward · Swap</span>
          <span className="inline-flex items-center gap-1.5"><StatusDot tone="blue" /> Interest Rate Swaps</span>
          <span className="inline-flex items-center gap-1.5"><StatusDot tone="green" /> Cash Equities</span>
        </motion.div>
      </div>
    </section>
  );
}
