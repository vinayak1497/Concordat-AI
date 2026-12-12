"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  Database,
  FileText,
  GitCompareArrows,
  ShieldCheck,
  Sparkles,
  UserRoundCheck,
} from "lucide-react";
import { AppIcon, CtaLink, Eyebrow, Reveal } from "./primitives";
import { Wordmark } from "./logo";

const groups = [
  {
    title: "Platform",
    links: [
      ["Overview", "#platform"],
      ["Capabilities", "#capabilities"],
      ["Workspace", "#workspace"],
      ["Governance", "#governance"],
    ],
  },
  {
    title: "Capabilities",
    links: [
      ["Document intelligence", "#capabilities"],
      ["Intelligent matching", "#tour"],
      ["Exception management", "#tour"],
      ["Concordat Intelligence", "#intelligence"],
    ],
  },
  {
    title: "Resources",
    links: [
      ["Product tour", "#tour"],
      ["Insights", "#insights"],
      ["FAQ", "#faq"],
      ["Contact", "#contact"],
    ],
  },
  {
    title: "Company",
    links: [
      ["Roles", "#roles"],
      ["Automations", "#automations"],
      ["Contact administrator", "#contact"],
      ["Employee sign in", "/login"],
    ],
  },
] as const;

const orbitIcons = [
  { icon: FileText, color: "#0066ff", left: "6%", top: "18%" },
  { icon: GitCompareArrows, color: "#635bff", left: "78%", top: "6%" },
  { icon: ShieldCheck, color: "#12a150", left: "88%", top: "58%" },
  { icon: Database, color: "#141414", left: "64%", top: "84%" },
  { icon: Sparkles, color: "#ccff00", foreground: "#141414", left: "20%", top: "78%" },
  { icon: UserRoundCheck, color: "#f59e0b", left: "3%", top: "50%" },
];

export default function Footer({ root = "" }: { root?: string }) {
  const withRoot = (href: string) => (href.startsWith("#") ? `${root}${href}` : href);
  return (
    <footer className="lp-footer pb-8 pt-8">
      <div className="lp-container">
        <Reveal y={24}>
          <div className="lp-footer-cta relative overflow-hidden p-6 sm:p-9 lg:p-12">
            <div className="grid items-center gap-8 lg:grid-cols-[1fr_300px] lg:gap-10">
              <div>
                <Eyebrow number="12" label="Employee sign in" />
                <h2 className="lp-h2 mt-4 max-w-[600px] text-[#141414] dark:text-night-ink">
                  Bring every trade
                  <br />
                  into agreement.
                </h2>
                <p className="mt-4 text-[16px] leading-[1.55] tracking-[-0.01em] text-[#8a8a8a] dark:text-night-muted">
                  Extract intelligently. Match precisely. Resolve confidently.
                </p>
                <div className="mt-6 flex flex-wrap gap-2.5">
                  <CtaLink href="/login" variant="primary" size="lg">Employee sign in</CtaLink>
                  <CtaLink href="/login" variant="secondary" size="lg" arrow={false}>Access workspace</CtaLink>
                </div>
                <p className="mt-4 flex items-center gap-1.5 text-[10px] text-[#a4a4a4] dark:text-night-muted">
                  <ShieldCheck className="h-3 w-3 text-[#12a150] dark:text-night-green" /> Independently approved workforce access. Human-controlled financial approvals.
                </p>
              </div>

              <div className="relative mx-auto hidden w-[280px] lg:block" aria-hidden="true">
                <div className="lp-orbit">
                  <span className="lp-orbit-ring" style={{ width: "100%", height: "100%" }} />
                  <span className="lp-orbit-ring" style={{ width: "68%", height: "68%" }} />
                  <span className="lp-orbit-ring" style={{ width: "38%", height: "38%" }} />
                  <span className="absolute left-1/2 top-1/2 grid h-14 w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[18px] bg-[#141414] text-[#ccff00] shadow-[0_20px_40px_-18px_rgba(20,20,20,0.45)]">
                    <GitCompareArrows className="h-5 w-5" />
                  </span>
                  {orbitIcons.map((item, index) => (
                    <span
                      key={index}
                      className="lp-orbit-icon"
                      style={{ left: item.left, top: item.top, animationDelay: `${index * 0.4}s` }}
                    >
                      <AppIcon icon={item.icon} color={item.color} foreground={item.foreground} size={40} radius={12} />
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </Reveal>

        <div className="mt-14 grid gap-10 border-b border-black/[0.06] dark:border-white/[0.06] pb-12 lg:grid-cols-[1.25fr_2fr]">
          <div>
            <Wordmark markSize={32} />
            <p className="mt-4 max-w-[280px] text-[12.5px] leading-[1.6] text-[#7a7a7a] dark:text-night-body">
              One intelligent workspace for trade confirmation, matching and exception resolution.
            </p>
            <div className="mt-5 flex flex-wrap gap-1.5">
              {["FX", "IRS", "Equities"].map((asset) => (
                <span key={asset} className="rounded-full border border-black/[0.06] dark:border-white/[0.06] bg-white dark:bg-night-card px-2 py-1 font-mono text-[8px] uppercase tracking-[0.08em] text-[#8a8a8a] dark:text-night-muted">
                  {asset}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-7 sm:grid-cols-4">
            {groups.map((group) => (
              <div key={group.title}>
                <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#9a9a9a] dark:text-night-muted">{group.title}</p>
                <ul className="mt-3 space-y-2">
                  {group.links.map(([label, href]) => (
                    <li key={label}>
                      {href.startsWith("#") ? (
                        <a href={withRoot(href)} className="lp-footer-link text-[12px]">{label}</a>
                      ) : (
                        <Link href={href} className="lp-footer-link text-[12px]">{label}</Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-4 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[10.5px] text-[#a4a4a4] dark:text-night-muted">© 2026 Concordat AI. All rights reserved.</p>
          <p className="max-w-[480px] text-[10px] leading-4 text-[#b0b0b0] dark:text-night-muted sm:text-right">
            Product preview. Demonstration data is synthetic; no customer activity, performance claims or certifications are represented.
          </p>
          <a href={withRoot("#top")} className="inline-flex items-center gap-1 text-[10.5px] font-medium text-[#7a7a7a] dark:text-night-body transition-colors hover:text-[#141414] dark:hover:text-night-ink">
            Back to top <ArrowUpRight className="h-3 w-3" />
          </a>
        </div>
      </div>
    </footer>
  );
}
