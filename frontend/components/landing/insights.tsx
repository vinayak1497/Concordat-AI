"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  CircleAlert,
  FileText,
  GitCompareArrows,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Reveal, SectionHeading } from "./primitives";

function CoverLifecycle() {
  return (
    <div className="lp-cover-blue lp-insight-cover">
      <div className="lp-cover-grid" />
      <div className="lp-insight-cover-inner absolute inset-0 flex items-center justify-center">
        <div className="relative h-[150px] w-[240px]">
          <div className="absolute left-2 top-7 w-[110px] -rotate-[5deg] rounded-[12px] border border-white/25 bg-white/95 dark:bg-night-card/95 p-2.5 shadow-[0_16px_30px_-18px_rgba(0,20,70,0.55)]">
            <div className="flex items-center gap-1.5 text-[7px] font-medium text-[#3f3f3f] dark:text-night-ink"><FileText className="h-2.5 w-2.5 text-[#0066ff] dark:text-night-blue" /> Internal record</div>
            <div className="mt-1.5 space-y-1">
              <div className="h-1 w-full rounded-full bg-[#ececec] dark:bg-night-inset" />
              <div className="h-1 w-3/4 rounded-full bg-[#ececec] dark:bg-night-inset" />
              <div className="h-1 w-1/2 rounded-full bg-[#cfe0ff] dark:bg-night-blue-soft" />
            </div>
            <p className="mt-1.5 font-mono text-[7px] text-[#0052d9] dark:text-night-blue">85.20</p>
          </div>
          <div className="absolute bottom-5 right-2 w-[110px] rotate-[5deg] rounded-[12px] border border-white/25 bg-white/95 dark:bg-night-card/95 p-2.5 shadow-[0_16px_30px_-18px_rgba(0,20,70,0.55)]">
            <div className="flex items-center gap-1.5 text-[7px] font-medium text-[#3f3f3f] dark:text-night-ink"><FileText className="h-2.5 w-2.5 text-[#635bff] dark:text-night-blue" /> Confirmation</div>
            <div className="mt-1.5 space-y-1">
              <div className="h-1 w-full rounded-full bg-[#ececec] dark:bg-night-inset" />
              <div className="h-1 w-2/3 rounded-full bg-[#ececec] dark:bg-night-inset" />
              <div className="h-1 w-3/4 rounded-full bg-[#ffe0c2] dark:bg-night-amber-soft" />
            </div>
            <p className="mt-1.5 font-mono text-[7px] text-[#a66200] dark:text-night-amber">85.45</p>
          </div>
          <span className="absolute left-1/2 top-1/2 grid h-8 w-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white bg-[#141414] text-[#ccff00] shadow-lg">
            <GitCompareArrows className="h-3.5 w-3.5" />
          </span>
          <span className="absolute bottom-1 left-1/2 -translate-x-1/2 rounded-full bg-white/15 px-2 py-1 font-mono text-[6.5px] text-white/90 backdrop-blur">
            Identify → compare → decide
          </span>
        </div>
      </div>
    </div>
  );
}

function CoverException() {
  return (
    <div className="lp-cover-ink lp-insight-cover">
      <div className="lp-cover-grid opacity-[0.08]" />
      <div className="lp-insight-cover-inner absolute inset-0 flex items-center justify-center p-5">
        <div className="w-full max-w-[250px] rounded-[14px] border border-white/10 bg-white/[0.055] p-3 backdrop-blur">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[7px] font-medium text-white/60"><CircleAlert className="h-2.5 w-2.5 text-[#ff8e91]" /> Exception · FX-1001</span>
            <span className="rounded-full bg-[#e5484d]/20 px-1.5 py-0.5 text-[6px] font-medium text-[#ffb4b6]">Critical</span>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            <div className="rounded-md bg-white/[0.06] p-2">
              <p className="text-[6px] uppercase tracking-[0.08em] text-white/30">Internal</p>
              <p className="mt-0.5 font-mono text-[10px] text-white">85.20</p>
            </div>
            <div className="rounded-md bg-[#e5484d]/15 p-2">
              <p className="text-[6px] uppercase tracking-[0.08em] text-[#ffb4b6]/60">External</p>
              <p className="mt-0.5 font-mono text-[10px] text-[#ffb4b6]">85.45</p>
            </div>
          </div>
          <div className="mt-2 flex items-center justify-between rounded-md bg-white/[0.06] px-2 py-1.5">
            <span className="text-[6.5px] text-white/40">Difference</span>
            <span className="font-mono text-[9px] font-semibold text-[#ffb4b6]">₹2,50,000</span>
          </div>
          <div className="mt-2 flex items-center gap-1 text-[6px] text-white/30">
            <span className="h-1 w-1 rounded-full bg-[#ffb4b6] dark:bg-night-red-soft" /> 18h 24m to settlement
          </div>
        </div>
      </div>
    </div>
  );
}

function CoverAI() {
  return (
    <div className="lp-cover-lime lp-insight-cover">
      <div className="lp-cover-grid opacity-[0.2]" />
      <div className="lp-insight-cover-inner absolute inset-0 flex items-center justify-center p-5">
        <div className="w-full max-w-[250px] rounded-[14px] border border-black/10 dark:border-white/10 bg-[#141414] p-3 shadow-[0_20px_40px_-20px_rgba(20,20,20,0.5)]">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[7px] font-medium text-white"><Sparkles className="h-2.5 w-2.5 text-[#ccff00]" /> Concordat Intelligence</span>
            <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[6px] text-white/50">FX-1001</span>
          </div>
          <div className="mt-2 rounded-md bg-white/[0.06] p-2">
            <p className="flex items-center gap-1 text-[6px] font-semibold uppercase tracking-[0.08em] text-[#7ee2aa] dark:text-night-green"><ShieldCheck className="h-2 w-2" /> Facts</p>
            <p className="mt-1 text-[7px] leading-3 text-white/60">Records show a ₹2,50,000 difference at 85.45.</p>
          </div>
          <div className="mt-1.5 rounded-md border border-dashed border-[#eccf9a]/40 dark:border-night-line/40 bg-[#fff4df]/10 dark:bg-night-amber-soft/10 p-2">
            <p className="flex items-center gap-1 text-[6px] font-semibold uppercase tracking-[0.08em] text-[#f5cc8a]"><CircleAlert className="h-2 w-2" /> Possible cause</p>
            <p className="mt-1 text-[7px] leading-3 text-white/45">A stale quote. Unverified.</p>
          </div>
          <div className="mt-1.5 flex items-center justify-between rounded-md bg-[#ccff00] px-2 py-1">
            <span className="text-[6.5px] font-semibold text-[#141414]">Human approval required</span>
            <Check className="h-2.5 w-2.5 text-[#141414]" strokeWidth={3} />
          </div>
        </div>
      </div>
    </div>
  );
}

const articles = [
  {
    category: "Lifecycle",
    title: "How confirmation and matching fit together",
    excerpt: "What is being agreed, what is being compared, and why the post-trade handshake needs both.",
    href: "/insights/confirmation-and-matching",
    cover: <CoverLifecycle />,
  },
  {
    category: "Operations",
    title: "Anatomy of a trade exception",
    excerpt: "Where breaks come from, how disputed amounts are calculated, and what a resolution needs before it closes.",
    href: "/insights/trade-exceptions",
    cover: <CoverException />,
  },
  {
    category: "Intelligence",
    title: "Where AI helps in post-trade",
    excerpt: "The difference between a grounded explanation and an autonomous decision, and why the boundary matters.",
    href: "/insights/ai-in-post-trade",
    cover: <CoverAI />,
  },
];

export default function Insights() {
  return (
    <section id="insights" className="lp-section" aria-labelledby="insights-title">
      <div className="lp-container">
        <div className="grid items-end gap-8 lg:grid-cols-[1fr_360px]">
          <SectionHeading
            number="09"
            label="Insights"
            align="left"
            title={
              <span id="insights-title">
                Understand the world
                <br />
                after execution.
              </span>
            }
          />
          <Reveal delay={0.1} className="lg:pb-1">
            <p className="max-w-[340px] text-[15px] leading-[1.55] tracking-[-0.01em] text-[#7a7a7a] dark:text-night-body lg:ml-auto">
              Plain-language guides to confirmations, breaks and the responsible use of intelligence in operations.
            </p>
          </Reveal>
        </div>

        <div className="mt-11 grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((article, index) => (
            <Reveal key={article.title} delay={index * 0.06} y={24}>
              <Link href={article.href} className="lp-insight-card group block">
                {article.cover}
                <div className="flex items-center justify-between gap-3">
                  <span className="lp-mono text-[9px] text-[#8a8a8a] dark:text-night-muted">{article.category}</span>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full border border-black/[0.07] dark:border-white/[0.07] bg-white dark:bg-night-card text-[#8a8a8a] dark:text-night-muted transition-all duration-300 group-hover:border-black group-hover:bg-[#141414] group-hover:text-white">
                    <ArrowUpRight className="h-3 w-3" />
                  </span>
                </div>
                <div>
                  <h3 className="text-[20px] font-medium leading-[1.22] tracking-[-0.035em] text-[#141414] dark:text-night-ink transition-colors group-hover:text-[#0052d9] dark:group-hover:text-night-blue">
                    {article.title}
                  </h3>
                  <p className="mt-2 text-[13px] leading-[1.55] text-[#8a8a8a] dark:text-night-muted">{article.excerpt}</p>
                </div>
                <span className="text-[11px] font-medium text-[#141414] dark:text-night-ink">Read article</span>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
