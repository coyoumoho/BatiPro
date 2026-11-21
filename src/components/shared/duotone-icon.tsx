"use client";

import { cn } from "@/lib/utils";

interface DuotoneIconProps {
  icon: React.ReactNode;
  size?: "sm" | "md" | "lg";
  variant?: "orange" | "navy" | "success" | "warning" | "destructive";
  className?: string;
}

const sizeMap = {
  sm: { box: "h-9 w-9", icon: "h-4 w-4" },
  md: { box: "h-11 w-11", icon: "h-5 w-5" },
  lg: { box: "h-14 w-14", icon: "h-7 w-7" },
};

const variantMap = {
  orange: "bg-primary/15 text-primary",
  navy: "bg-navy/10 text-navy",
  success: "bg-success/15 text-success",
  warning: "bg-warning/15 text-warning",
  destructive: "bg-destructive/10 text-destructive",
};

/** A two-tone icon badge: tinted rounded square background + accent-colored icon. */
export function DuotoneIcon({ icon, size = "md", variant = "orange", className }: DuotoneIconProps) {
  return (
    <div className={cn("flex items-center justify-center rounded-xl shrink-0", sizeMap[size].box, variantMap[variant], className)}>
      <span className={sizeMap[size].icon}>{icon}</span>
    </div>
  );
}
