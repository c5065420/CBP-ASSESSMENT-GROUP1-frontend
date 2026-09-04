import type { ReactNode } from "react";
import Button from "./Button";

export type BannerVariant = "crit" | "warn" | "safe";

const VARIANT_CLASSES: Record<BannerVariant, string> = {
  crit: "bg-crit-bg border-crit",
  warn: "bg-warn-bg border-warn",
  safe: "bg-safe-bg border-safe",
};

const TITLE_CLASSES: Record<BannerVariant, string> = {
  crit: "text-crit",
  warn: "text-warn",
  safe: "text-safe",
};

interface BannerProps {
  variant: BannerVariant;
  title: string;
  body?: ReactNode;
  /** Optional action button rendered right-aligned. */
  action?: {
    label: string;
    onClick: () => void;
    variant?: "default" | "ghost" | "danger" | "warn";
  };
  className?: string;
}

/**
 * Banner — ports the .banner styles from coldline_prototype.html (lines 118-124).
 */
export default function Banner({
  variant,
  title,
  body,
  action,
  className = "",
}: BannerProps) {
  return (
    <div
      className={`flex items-center gap-4 rounded-[8px] border-l-[3px] px-5 py-4 ${VARIANT_CLASSES[variant]} ${className}`}
    >
      <div className="min-w-0">
        <b className={`block text-[14px] ${TITLE_CLASSES[variant]}`}>{title}</b>
        {body && (
          <small className="block text-[11.5px] leading-[1.5] text-muted">
            {body}
          </small>
        )}
      </div>
      {action && (
        <Button
          size="sm"
          variant={action.variant ?? "ghost"}
          onClick={action.onClick}
          className="ml-auto shrink-0"
        >
          {action.label}
        </Button>
      )}
    </div>
  );
}

/*
 * Example:
 *   <Banner variant="crit" title="Temperature outside the safe band"
 *           body="Readings are above the contracted maximum." />
 */
