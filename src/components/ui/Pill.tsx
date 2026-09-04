import type { ReactNode } from "react";

export type PillVariant = "safe" | "warn" | "crit" | "idle";

const VARIANT_CLASSES: Record<PillVariant, string> = {
  safe: "bg-safe-bg text-safe",
  warn: "bg-warn-bg text-warn",
  crit: "bg-crit-bg text-crit",
  idle: "bg-canvas text-muted",
};

interface PillProps {
  variant?: PillVariant;
  children: ReactNode;
  className?: string;
}

/**
 * Pill — ports the .pill styles from coldline_prototype.html (lines 103-107).
 */
export default function Pill({
  variant = "idle",
  children,
  className = "",
}: PillProps) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-[11px] px-[11px] py-[3px] text-[10.5px] font-bold tracking-[0.6px] ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

/*
 * Example:
 *   <Pill variant="crit">BREACH</Pill>
 *   <Pill variant="safe">IN BAND</Pill>
 */
