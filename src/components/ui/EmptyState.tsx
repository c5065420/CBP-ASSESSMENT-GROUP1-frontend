import type { ReactNode } from "react";
import Button from "./Button";

interface EmptyStateProps {
  title: string;
  body?: ReactNode;
  /** Optional action button rendered below the body copy. */
  action?: { label: string; onClick: () => void };
  className?: string;
}

/**
 * EmptyState — ports the .empty styles from coldline_prototype.html
 * (lines 150-153): dashed border, title, body, optional action.
 */
export default function EmptyState({
  title,
  body,
  action,
  className = "",
}: EmptyStateProps) {
  return (
    <div
      className={`rounded-[10px] border-[1.5px] border-dashed border-line bg-canvas px-5 py-[34px] text-center ${className}`}
    >
      <b className="block text-[14px] text-text">{title}</b>
      {body && (
        <p className="mx-auto mb-4 mt-1.5 max-w-[380px] text-[12px] leading-[1.6] text-muted">
          {body}
        </p>
      )}
      {action && <Button onClick={action.onClick}>{action.label}</Button>}
    </div>
  );
}

/*
 * Example:
 *   <EmptyState title="No shipments yet"
 *               body="Create a shipment to start monitoring."
 *               action={{ label: "Create the first shipment", onClick: openDialog }} />
 */
