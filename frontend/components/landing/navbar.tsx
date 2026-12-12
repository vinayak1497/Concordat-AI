"use client";
import ThemeToggle from "../ui/sun-moon-theme-toggle";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  CircleHelp,
  Compass,
  Grid2X2,
  Layers3,
  Menu,
  PanelsTopLeft,
  Send,
  ShieldCheck,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "../../lib/cn";
import { ConcordatMark } from "./logo";

type NavItem = {
  label: string;
  href: string;
  description: string;
  icon: LucideIcon;
};

const platformItems: NavItem[] = [
  {
    label: "Platform overview",
    href: "#platform",
    description: "One workspace for the full confirmation lifecycle.",
    icon: Layers3,
  },
  {
    label: "Capabilities",
    href: "#capabilities",
    description: "Extraction, matching, exceptions and intelligence.",
    icon: Grid2X2,
  },
  {
    label: "Workspace",
    href: "#workspace",
    description: "A clear view of trades, breaks and deadlines.",
    icon: PanelsTopLeft,
  },
  {
    label: "Governance",
    href: "#governance",
    description: "Maker-checker control with a traceable audit trail.",
    icon: ShieldCheck,
  },
];

const resourceItems: NavItem[] = [
  {
    label: "Product tour",
    href: "#tour",
    description: "Follow one trade from intake to resolution.",
    icon: Compass,
  },
  {
    label: "Insights",
    href: "#insights",
    description: "Plain-language guides to post-trade operations.",
    icon: BookOpen,
  },
  {
    label: "FAQ",
    href: "#faq",
    description: "Access, instruments, documents and AI.",
    icon: CircleHelp,
  },
  {
    label: "Contact",
    href: "#contact",
    description: "Talk to us about your post-trade workflow.",
    icon: Send,
  },
];

export default function Navbar({ root = "" }: { root?: string }) {
  const withRoot = (href: string) => (href.startsWith("#") ? `${root}${href}` : href);
  const [scrolled, setScrolled] = React.useState(false);
  const [dropdown, setDropdown] = React.useState<"platform" | "resources" | null>(null);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 32);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDropdown(null);
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const closeAll = () => {
    setDropdown(null);
    setMobileOpen(false);
  };

  const menu = (items: NavItem[], onNavigate: () => void) => (
    <div className="grid gap-0.5 p-1.5 sm:grid-cols-2">
      {items.map((item) => (
        <a
          key={item.href}
          href={withRoot(item.href)}
          onClick={onNavigate}
          className="group/item flex items-start gap-3 rounded-[14px] px-3 py-2.5 transition-colors hover:bg-[#f5f5f5] dark:hover:bg-night-raised"
        >
          <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-[10px] border border-black/[0.06] dark:border-white/[0.06] bg-white dark:bg-night-card text-[#4a4a4a] dark:text-night-body shadow-[0_1px_2px_rgba(20,20,20,0.04)]">
            <item.icon className="h-[15px] w-[15px]" strokeWidth={1.9} />
          </span>
          <span className="min-w-0">
            <span className="block text-[13px] font-medium leading-5 tracking-[-0.012em] text-[#141414] dark:text-night-ink">
              {item.label}
            </span>
            <span className="mt-0.5 block text-[11px] leading-4 tracking-[-0.005em] text-[#8a8a8a] dark:text-night-muted">
              {item.description}
            </span>
          </span>
        </a>
      ))}
    </div>
  );

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-3">
      <div
        className={cn(
          "pointer-events-auto flex w-full flex-col items-stretch transition-[padding] duration-500",
          scrolled ? "pt-2" : "pt-3 sm:pt-5",
        )}
        style={{ maxWidth: 1000 }}
      >
        <div
          className={cn(
            "relative flex items-center justify-between gap-2 rounded-[26px] border border-black/[0.055] dark:border-white/[0.055] bg-white/92 dark:bg-night-card/92 backdrop-blur-xl transition-all duration-500",
            scrolled
              ? "h-[52px] pl-2 pr-1.5 shadow-[0_18px_45px_-22px_rgba(20,20,20,0.4),inset_0_1px_0_rgba(255,255,255,0.9)]"
              : "h-[58px] pl-2.5 pr-2 shadow-[0_16px_40px_-20px_rgba(20,20,20,0.28),inset_0_1px_0_rgba(255,255,255,0.9)]",
          )}
        >
          <a
            href={withRoot("#top")}
            onClick={closeAll}
            className="flex shrink-0 items-center gap-2 rounded-full outline-offset-4"
            aria-label="Concordat AI, back to top"
          >
            <ConcordatMark size={scrolled ? 36 : 40} />
            <span className="hidden text-[16px] font-semibold tracking-[-0.045em] text-[#141414] dark:text-night-ink lg:block">
              Concordat <span className="font-normal text-[#8a8a8a] dark:text-night-muted">AI</span>
            </span>
          </a>

          <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Primary">
            <div
              className="relative"
              onMouseEnter={() => setDropdown("platform")}
              onMouseLeave={() => setDropdown(null)}
            >
              <button
                type="button"
                aria-expanded={dropdown === "platform"}
                aria-haspopup="true"
                onClick={() =>
                  setDropdown((current) => (current === "platform" ? null : "platform"))
                }
                className={cn(
                  "flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium tracking-[-0.01em] text-[#3d3d3d] dark:text-night-ink transition-colors hover:bg-black/[0.04] dark:hover:bg-white/[0.04] hover:text-[#141414] dark:hover:text-night-ink",
                  dropdown === "platform" && "bg-black/[0.04] dark:bg-white/[0.04] text-[#141414] dark:text-night-ink",
                )}
              >
                Platform
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 text-[#9a9a9a] dark:text-night-muted transition-transform duration-300",
                    dropdown === "platform" && "rotate-180",
                  )}
                  strokeWidth={2}
                />
              </button>
              <AnimatePresence>
                {dropdown === "platform" ? (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.985 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.99 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute left-0 top-[calc(100%+8px)] w-[440px] overflow-hidden rounded-[20px] border border-black/[0.06] dark:border-white/[0.06] bg-white dark:bg-night-card shadow-[0_30px_70px_-30px_rgba(20,20,20,0.45)]"
                  >
                    {menu(platformItems, closeAll)}
                    <div className="mx-3 mb-2 mt-1 flex items-center justify-between border-t border-black/[0.05] dark:border-white/[0.05] px-1 pt-2.5">
                      <span className="lp-mono text-[9px] text-[#a4a4a4] dark:text-night-muted">Built for post-trade</span>
                      <a
                        href={withRoot("#tour")}
                        onClick={closeAll}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#141414] dark:text-night-ink"
                      >
                        Take the tour <ArrowUpRight className="h-3 w-3" />
                      </a>
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>

            <a href={withRoot("#tour")} className="rounded-full px-3 py-2 text-[13px] font-medium tracking-[-0.01em] text-[#3d3d3d] dark:text-night-ink transition-colors hover:bg-black/[0.04] dark:hover:bg-white/[0.04] hover:text-[#141414] dark:hover:text-night-ink">
              Product tour
            </a>
            <a href={withRoot("#roles")} className="rounded-full px-3 py-2 text-[13px] font-medium tracking-[-0.01em] text-[#3d3d3d] dark:text-night-ink transition-colors hover:bg-black/[0.04] dark:hover:bg-white/[0.04] hover:text-[#141414] dark:hover:text-night-ink">
              Roles
            </a>
            <a href={withRoot("#insights")} className="rounded-full px-3 py-2 text-[13px] font-medium tracking-[-0.01em] text-[#3d3d3d] dark:text-night-ink transition-colors hover:bg-black/[0.04] dark:hover:bg-white/[0.04] hover:text-[#141414] dark:hover:text-night-ink">
              Insights
            </a>

            <div
              className="relative"
              onMouseEnter={() => setDropdown("resources")}
              onMouseLeave={() => setDropdown(null)}
            >
              <button
                type="button"
                aria-expanded={dropdown === "resources"}
                aria-haspopup="true"
                onClick={() =>
                  setDropdown((current) => (current === "resources" ? null : "resources"))
                }
                className={cn(
                  "flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium tracking-[-0.01em] text-[#3d3d3d] dark:text-night-ink transition-colors hover:bg-black/[0.04] dark:hover:bg-white/[0.04] hover:text-[#141414] dark:hover:text-night-ink",
                  dropdown === "resources" && "bg-black/[0.04] dark:bg-white/[0.04] text-[#141414] dark:text-night-ink",
                )}
              >
                Resources
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 text-[#9a9a9a] dark:text-night-muted transition-transform duration-300",
                    dropdown === "resources" && "rotate-180",
                  )}
                  strokeWidth={2}
                />
              </button>
              <AnimatePresence>
                {dropdown === "resources" ? (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.985 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.99 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute right-0 top-[calc(100%+8px)] w-[440px] overflow-hidden rounded-[20px] border border-black/[0.06] dark:border-white/[0.06] bg-white dark:bg-night-card shadow-[0_30px_70px_-30px_rgba(20,20,20,0.45)]"
                  >
                    {menu(resourceItems, closeAll)}
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5">
            <ThemeToggle />
            <span className="mx-1 hidden h-5 w-px bg-black/[0.08] dark:bg-white/[0.08] sm:block" />
            <Link
              href="/login"
              className="hidden h-10 items-center gap-1.5 rounded-full border border-black/[0.08] dark:border-white/[0.08] px-4 text-[13px] font-medium tracking-[-0.01em] text-[#3d3d3d] dark:text-night-ink transition-colors hover:bg-black/[0.04] dark:hover:bg-white/[0.04] lg:flex"
            >
              Access workspace
            </Link>
            <Link
              href="/login"
              className="group hidden h-10 items-center gap-2 rounded-full bg-[#141414] pl-4 pr-1.5 text-[13px] font-medium tracking-[-0.01em] text-white transition-colors hover:bg-[#2b2b2b] sm:flex"
            >
              Employee sign in
              <span className="grid h-7 w-7 place-items-center rounded-full bg-white dark:bg-night-card text-[#141414] dark:text-night-ink transition-transform duration-300 group-hover:rotate-45">
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2.2} />
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((open) => !open)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              className="grid h-10 w-10 place-items-center rounded-full bg-[#f1f1f1] dark:bg-night-raised text-[#141414] dark:text-night-ink transition-colors hover:bg-[#e8e8e8] dark:hover:bg-night-inset lg:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileOpen ? (
            <motion.div
              id="mobile-navigation"
              initial={{ opacity: 0, y: -6, height: 0 }}
              animate={{ opacity: 1, y: 0, height: "auto" }}
              exit={{ opacity: 0, y: -6, height: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="mt-1.5 overflow-hidden rounded-[24px] border border-black/[0.06] dark:border-white/[0.06] bg-white dark:bg-night-card shadow-[0_30px_70px_-30px_rgba(20,20,20,0.4)]"
            >
              <div className="max-h-[calc(100svh-100px)] overflow-y-auto p-2.5">
                <p className="lp-mono px-3 pb-1 pt-2 text-[9px] text-[#a4a4a4] dark:text-night-muted">Platform</p>
                {menu(platformItems, closeAll)}
                <p className="lp-mono px-3 pb-1 pt-3 text-[9px] text-[#a4a4a4] dark:text-night-muted">Resources</p>
                {menu(resourceItems, closeAll)}
                <div className="mt-2 grid gap-2 border-t border-black/[0.06] dark:border-white/[0.06] p-1 pt-3">
                  <Link
                    href="/login"
                    onClick={closeAll}
                    className="flex h-11 items-center justify-center gap-1.5 rounded-full border border-black/[0.08] dark:border-white/[0.08] text-[13px] font-medium text-[#141414] dark:text-night-ink"
                  >
                    Access workspace
                  </Link>
                  <Link
                    href="/login"
                    onClick={closeAll}
                    className="flex h-11 items-center justify-center gap-1.5 rounded-full bg-[#141414] text-[13px] font-medium text-white"
                  >
                    Employee sign in <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </header>
  );
}
