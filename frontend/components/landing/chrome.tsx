import * as React from "react";
import { cn } from "../../lib/cn";
import type { LucideIcon } from "lucide-react";

export function WindowFrame({
  title,
  icon: Icon,
  actions,
  children,
  className,
  bodyClassName,
}: {
  title?: React.ReactNode;
  icon?: LucideIcon;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-[16px] border border-black/[0.07] dark:border-white/[0.07] bg-white dark:bg-night-card shadow-[0_18px_40px_-34px_rgba(20,20,20,0.45)]",
        className,
      )}
    >
      {title ? (
        <div className="flex h-9 items-center justify-between gap-3 border-b border-black/[0.055] dark:border-white/[0.055] bg-[#fbfbfb] dark:bg-night-card px-3">
          <div className="flex min-w-0 items-center gap-2 text-[11px] font-medium tracking-[-0.01em] text-[#3f3f3f] dark:text-night-ink">
            {Icon ? <Icon className="h-3.5 w-3.5 text-[#0066ff] dark:text-night-blue" strokeWidth={2} /> : null}
            <span className="truncate">{title}</span>
          </div>
          {actions ? <div className="flex shrink-0 items-center gap-1.5">{actions}</div> : null}
        </div>
      ) : null}
      <div className={bodyClassName}>{children}</div>
    </div>
  );
}

const tones = {
  green: "bg-[#e7f6ee] dark:bg-night-green-soft text-[#0d7a3b] dark:text-night-green",
  amber: "bg-[#fff4df] dark:bg-night-amber-soft text-[#a66200] dark:text-night-amber",
  red: "bg-[#fdecec] dark:bg-night-red-soft text-[#b3262a] dark:text-night-red",
  blue: "bg-[#eaf2ff] dark:bg-night-blue-soft text-[#0052d9] dark:text-night-blue",
  gray: "bg-[#f1f1f1] dark:bg-night-raised text-[#666] dark:text-night-body",
  dark: "bg-[#ededed] dark:bg-night-raised text-[#3f3f3f] dark:text-night-ink",
} as const;

export type Tone = keyof typeof tones;

export function Status({
  tone = "green",
  children,
  dot = true,
  className,
}: {
  tone?: Tone;
  children: React.ReactNode;
  dot?: boolean;
  className?: string;
}) {
  const dotColors = {
    green: "#12a150",
    amber: "#f59e0b",
    red: "#e5484d",
    blue: "#0066ff",
    gray: "#9a9a9a",
    dark: "#666",
  } as const;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-medium leading-[1.35] whitespace-nowrap",
        tones[tone],
        className,
      )}
    >
      {dot ? (
        <span
          className="h-1 w-1 rounded-full"
          style={{ background: dotColors[tone] }}
        />
      ) : null}
      {children}
    </span>
  );
}

export function MicroLabel({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <p className={cn("lp-mono text-[9px] text-[#9a9a9a] dark:text-night-muted", className)}>{children}</p>;
}

export function DataRow({
  label,
  value,
  mono = true,
  className,
  valueClassName,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  mono?: boolean;
  className?: string;
  valueClassName?: string;
}) {
  return (
    <div className={cn("flex items-center justify-between gap-3 py-[6px]", className)}>
      <span className="min-w-0 truncate text-[10px] leading-4 text-[#7a7a7a] dark:text-night-body">{label}</span>
      <span
        className={cn(
          "shrink-0 text-[10px] font-medium leading-4 text-[#262626] dark:text-night-ink",
          mono && "font-mono tracking-[-0.02em]",
          valueClassName,
        )}
      >
        {value}
      </span>
    </div>
  );
}

export function Avatar({
  initials,
  color = "#0066ff",
  size = 22,
  className,
}: {
  initials: string;
  color?: string;
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-grid shrink-0 place-items-center rounded-full font-mono text-[8px] font-semibold text-white",
        className,
      )}
      style={{ width: size, height: size, background: color }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

export function Delta({
  children,
  tone = "red",
}: {
  children: React.ReactNode;
  tone?: "red" | "green" | "blue";
}) {
  const colors = {
    red: "bg-[#fdecec] dark:bg-night-red-soft text-[#b3262a] dark:text-night-red",
    green: "bg-[#e7f6ee] dark:bg-night-green-soft text-[#0d7a3b] dark:text-night-green",
    blue: "bg-[#eaf2ff] dark:bg-night-blue-soft text-[#0052d9] dark:text-night-blue",
  } as const;
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[9px] font-semibold", colors[tone])}>
      {children}
    </span>
  );
}

export function MiniButton({
  children,
  active = false,
  className,
}: {
  children: React.ReactNode;
  active?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-md px-2 text-[9px] font-medium",
        active ? "bg-[#141414] text-white" : "bg-[#f4f4f4] dark:bg-night-raised text-[#5c5c5c] dark:text-night-body",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function PulseDot({ className }: { className?: string }) {
  return (
    <span className={cn("relative inline-flex h-1.5 w-1.5", className)}>
      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#12a150] opacity-50" />
      <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#12a150]" />
    </span>
  );
}
