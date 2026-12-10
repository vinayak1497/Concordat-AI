import * as React from "react";
import Link from "next/link";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/cn";

export const buttonVariants = cva(
  "group inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium tracking-[-0.01em] transition-colors duration-200 disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6793ff]",
  {
    variants: {
      variant: {
        primary: "bg-[#141414] text-white hover:bg-[#2b2b2b] dark:bg-night-ink dark:text-night-base dark:hover:bg-white",
        secondary: "bg-[#f0f0f0] text-[#141414] hover:bg-[#e7e7e7] dark:bg-night-raised dark:text-night-ink dark:hover:bg-night-inset",
        accent: "bg-[#0066ff] text-white hover:bg-[#0052d9]",
        outline:
          "border border-black/10 bg-white text-[#141414] hover:border-black/20 hover:bg-[#fafafa] dark:border-night-line dark:bg-night-card dark:text-night-ink dark:hover:bg-night-raised",
        inverse: "bg-white text-[#141414] hover:bg-[#ededed]",
        inverseSubtle:
          "bg-white/10 text-white ring-1 ring-inset ring-white/15 hover:bg-white/15",
        ghost: "text-[#141414] hover:bg-black/[0.05] dark:text-night-ink dark:hover:bg-white/10",
      },
      size: {
        sm: "h-9 px-4 text-[13px]",
        default: "h-[46px] px-5 text-[15px]",
        lg: "h-[52px] px-6 text-base",
        nav: "h-11 pl-5 pr-2 text-[14px]",
      },
    },
    defaultVariants: { variant: "primary", size: "default" },
  },
);

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants>;

export function Button({
  className,
  variant,
  size,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}

type ButtonLinkProps = React.ComponentProps<typeof Link> &
  VariantProps<typeof buttonVariants>;

export function ButtonLink({
  className,
  variant,
  size,
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}
