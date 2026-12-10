"use client";

import * as React from "react";
import Link from "next/link";
import { motion, type Variants } from "motion/react";
import {
  ArrowUpRight,
  Check,
  type LucideIcon,
} from "lucide-react";
import { cn } from "../../lib/cn";
import { buttonVariants } from "../ui/button";

const ease = [0.22, 1, 0.36, 1] as const;

export function Eyebrow({
  number,
  label,
  inverse = false,
  className,
}: {
  number: string;
  label: string;
  inverse?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "inline-flex w-fit items-center gap-1 rounded-full border p-1 shadow-[0_1px_2px_rgba(20,20,20,0.06)]",
        inverse
          ? "border-white/10 bg-[#1d1d1d]"
          : "border-black/[0.05] dark:border-white/[0.05] bg-white/90 dark:bg-night-card/90 backdrop-blur",
        className,
      )}
    >
      <span className="flex h-[26px] min-w-[34px] items-center justify-center gap-1.5 rounded-[8px] bg-[#0066ff] px-2 font-mono text-[11px] font-medium leading-none text-white">
        {number}
        <span className="h-1.5 w-1.5 rounded-[2px] bg-[#ccff00]" />
      </span>
      <span
        className={cn(
          "pr-2.5 pl-1.5 text-[13px] font-medium tracking-[-0.01em]",
          inverse ? "text-white" : "text-[#141414] dark:text-night-ink",
        )}
      >
        {label}
      </span>
    </div>
  );
}

export function AppIcon({
  icon: Icon,
  color = "#0066ff",
  foreground = "#ffffff",
  size = 56,
  radius = 17,
  className,
  glow = false,
}: {
  icon: LucideIcon;
  color?: string;
  foreground?: string;
  size?: number;
  radius?: number;
  className?: string;
  glow?: boolean;
}) {
  return (
    <span
      className={cn("lp-appicon", className)}
      style={
        {
          width: size,
          height: size,
          borderRadius: radius,
          background: color,
          color: foreground,
          "--icon-glow": `${color}4d`,
        } as React.CSSProperties
      }
      aria-hidden="true"
    >
      {glow ? <span className="lp-appicon-glow" /> : null}
      <Icon
        strokeWidth={2.15}
        style={{ width: Math.round(size * 0.42), height: Math.round(size * 0.42) }}
      />
      <span className="lp-appicon-sheen" />
    </span>
  );
}

export function Reveal({
  children,
  className,
  delay = 0,
  y = 24,
  blur = 0,
  once = true,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  blur?: number;
  once?: boolean;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y, filter: `blur(${blur}px)` }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once, margin: "-10% 0px -10% 0px" }}
      transition={{ duration: 0.85, delay, ease }}
    >
      {children}
    </motion.div>
  );
}

const wordVariants: Variants = {
  hidden: { opacity: 0, y: 18, filter: "blur(7px)" },
  show: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.7, ease },
  },
};

export function WordReveal({
  text,
  className,
  delay = 0,
  stagger = 0.035,
  as: Tag = "span",
  once = true,
}: {
  text: string;
  className?: string;
  delay?: number;
  stagger?: number;
  as?: "span" | "h1" | "h2" | "h3" | "p";
  once?: boolean;
}) {
  const lines = text.split("\n");
  let wordIndex = 0;
  return (
    <Tag className={className}>
      {lines.map((line, lineIndex) => (
        <span key={`${line}-${lineIndex}`} className="block">
          {line.split(/(\s+)/).map((token, index) => {
            if (!token.trim()) return <React.Fragment key={index}> </React.Fragment>;
            const current = wordIndex++;
            return (
              <motion.span
                key={`${token}-${index}`}
                className="inline-block"
                variants={wordVariants}
                initial="hidden"
                whileInView="show"
                viewport={{ once, margin: "-12% 0px" }}
                transition={{ delay: delay + current * stagger }}
              >
                {token}
              </motion.span>
            );
          })}
        </span>
      ))}
    </Tag>
  );
}

export function SectionHeading({
  number,
  label,
  title,
  description,
  align = "center",
  inverse = false,
  titleClassName,
  descriptionClassName,
}: {
  number: string;
  label: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  align?: "center" | "left";
  inverse?: boolean;
  titleClassName?: string;
  descriptionClassName?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4",
        align === "center" ? "items-center text-center" : "items-start",
      )}
    >
      <Reveal y={14}>
        <Eyebrow number={number} label={label} inverse={inverse} />
      </Reveal>
      <Reveal delay={0.06} y={18}>
        <h2
          className={cn(
            "lp-h2 max-w-[850px]",
            inverse ? "text-white" : "text-[#141414] dark:text-night-ink",
            titleClassName,
          )}
        >
          {title}
        </h2>
      </Reveal>
      {description ? (
        <Reveal delay={0.12} y={16}>
          <p
            className={cn(
              "lp-lede max-w-[520px]",
              inverse ? "text-white/60" : "text-[#707070] dark:text-night-body",
              descriptionClassName,
            )}
          >
            {description}
          </p>
        </Reveal>
      ) : null}
    </div>
  );
}

export function CtaLink({
  href,
  children,
  variant = "primary",
  size = "default",
  className,
  arrow = true,
  external = false,
}: {
  href: string;
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "accent" | "outline" | "inverse" | "inverseSubtle";
  size?: "sm" | "default" | "lg" | "nav";
  className?: string;
  arrow?: boolean;
  external?: boolean;
}) {
  const content = (
    <>
      {children}
      {arrow ? (
        <ArrowUpRight
          className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          strokeWidth={2}
        />
      ) : null}
    </>
  );
  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className={cn(buttonVariants({ variant, size }), className)}
      >
        {content}
      </a>
    );
  }
  return (
    <Link href={href} className={cn(buttonVariants({ variant, size }), className)}>
      {content}
    </Link>
  );
}

export function CheckItem({
  children,
  inverse = false,
}: {
  children: React.ReactNode;
  inverse?: boolean;
}) {
  return (
    <li className="flex items-start gap-3">
      <span className="mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-[#e7f6ee] dark:bg-night-green-soft text-[#12a150] dark:text-night-green">
        <Check className="h-3 w-3" strokeWidth={3} />
      </span>
      <span
        className={cn(
          "text-[15px] leading-6 tracking-[-0.01em]",
          inverse ? "text-white/75" : "text-[#4a4a4a] dark:text-night-body",
        )}
      >
        {children}
      </span>
    </li>
  );
}

export function StatusDot({ tone = "green" }: { tone?: "green" | "blue" | "amber" | "red" }) {
  const colors = {
    green: "#12a150",
    blue: "#0066ff",
    amber: "#f59e0b",
    red: "#e5484d",
  };
  return (
    <span
      className="inline-block h-1.5 w-1.5 rounded-full"
      style={{ background: colors[tone] }}
    />
  );
}
