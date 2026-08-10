import Pill from "./Pill";
import type { PillVariant } from "./Pill";
import type { ShipmentStatus } from "../../api/types";

const STATUS_TO_VARIANT: Record<ShipmentStatus, PillVariant> = {
  "IN BAND": "safe",
  BREACH: "crit",
  OFFLINE: "warn",
  "NO DEVICE": "idle",
};

interface StatusPillProps {
  status: ShipmentStatus;
  className?: string;
}

/**
 * StatusPill — maps a shipment status string to the matching pill variant
 * (IN BAND -> safe, BREACH -> crit, OFFLINE -> warn, NO DEVICE -> idle).
 */
export default function StatusPill({
  status,
  className = "",
}: StatusPillProps) {
  return (
    <Pill variant={STATUS_TO_VARIANT[status]} className={className}>
      {status}
    </Pill>
  );
}

/*
 * Example:
 *   <StatusPill status={statusOf(shipment).k} />
 */
