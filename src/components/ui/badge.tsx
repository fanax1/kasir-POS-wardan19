import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium leading-none whitespace-nowrap",
  {
    variants: {
      variant: {
        paid: "bg-accent-deep text-accent-tint border border-accent/60",
        void: "bg-danger-tint text-danger-text border border-danger/40",
        inactive: "bg-night-3 text-night-text border border-night-rule",
        stamp: "bg-[#2e2410] text-stamp border border-stamp/40",
      },
    },
    defaultVariants: {
      variant: "paid",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
