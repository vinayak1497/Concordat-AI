import * as React from "react";
import { cn } from "../../lib/cn";

export function ConcordatMark({
  size = 40,
  inverse = false,
  className,
}: {
  size?: number;
  inverse?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 40 40"
      width={size}
      height={size}
      className={cn("shrink-0", className)}
      aria-hidden="true"
    >
      <circle cx="20" cy="20" r="20" fill={inverse ? "#ffffff" : "#141414"} />
      <path
        d="M25.7 13.1a9 9 0 1 0 0 13.8"
        fill="none"
        stroke={inverse ? "#141414" : "#ffffff"}
        strokeWidth="2.7"
        strokeLinecap="round"
      />
      <circle cx="27.8" cy="20" r="1.9" fill="#ccff00" />
    </svg>
  );
}

export function Wordmark({
  inverse = false,
  markSize = 30,
  className,
}: {
  inverse?: boolean;
  markSize?: number;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <ConcordatMark size={markSize} inverse={inverse} />
      <span
        className={cn(
          "text-[18px] font-semibold tracking-[-0.045em]",
          inverse ? "text-white" : "text-[#141414] dark:text-night-ink",
        )}
      >
        Concordat{" "}
        <span className={cn("font-normal", inverse ? "text-white/55" : "text-[#8a8a8a] dark:text-night-muted")}>
          AI
        </span>
      </span>
    </span>
  );
}
