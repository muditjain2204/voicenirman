import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "border-[#d4af37]/35 bg-[#d4af37]/15 text-[#e8c967]",
        secondary: "border-slate-700 bg-slate-800/80 text-slate-300",
        success: "border-emerald-500/35 bg-emerald-500/15 text-emerald-300",
        warning: "border-amber-500/35 bg-amber-500/15 text-amber-300",
        danger: "border-red-500/35 bg-red-500/15 text-red-300",
      },
    },
    defaultVariants: {
      variant: "secondary",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant, className }))} {...props} />;
}
