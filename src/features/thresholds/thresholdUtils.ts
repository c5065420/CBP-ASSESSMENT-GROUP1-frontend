import type { Device, Shipment, ThresholdSettings } from "../../api/types";
import { online } from "../shipments/shipmentUtils";

/** Cargo types governed by the editable fleet band. */
export const FLEET_BANDED = new Set(["Vaccine consignment", "Pharmaceutical"]);

export interface DraftValues {
  min: string;
  max: string;
  rhMax: string;
  shockMax: string;
  interval: string;
  hysteresis: string;
}

/** Current saved values as the form should display them. */
export function thCurrent(settings: ThresholdSettings): DraftValues {
  return {
    min: String(settings.thresholds.min),
    max: String(settings.thresholds.max),
    rhMax: String(settings.thresholds.rhMax),
    shockMax: String(settings.thresholds.shockMax),
    interval: String(settings.thresholds.interval),
    hysteresis: String(settings.hysteresis),
  };
}

/** Whether the draft differs from the saved values (case-insensitive numbers). */
export function thDirty(
  draft: DraftValues,
  settings: ThresholdSettings,
): boolean {
  const current = thCurrent(settings);
  return (Object.keys(current) as Array<keyof DraftValues>).some((key) => {
    const d = parseFloat(draft[key]);
    const c = parseFloat(current[key]);
    return Number.isNaN(d)
      ? draft[key].trim() !== current[key].trim()
      : d !== c;
  });
}

/** Validate the parsed draft, returning a user-facing error message or null. */
export function thValidate(v: {
  min: number;
  max: number;
  rhMax: number;
  shockMax: number;
  interval: number;
  hys: number;
}): string | null {
  if (Object.values(v).some(Number.isNaN))
    return "Every field must be a number.";
  if (v.min >= v.max)
    return `Minimum (${v.min}) must be below maximum (${v.max}).`;
  if (v.rhMax < 1 || v.rhMax > 100)
    return "Humidity limit must be between 1 and 100%.";
  if (v.shockMax <= 0) return "Shock limit must be greater than zero.";
  if (v.interval < 1) return "Sample interval must be at least 1 second.";
  if (v.hys < 0) return "Hysteresis cannot be negative.";
  if (v.hys >= v.max - v.min)
    return "Hysteresis must be smaller than the band width.";
  return null;
}

/**
 * Which online, fleet-banded shipments would newly breach under the proposed
 * band (currently inside the saved band, outside the new one).
 */
export function bandImpact(
  shipments: Shipment[],
  devices: Device[],
  saved: { min: number; max: number },
  next: { min: number; max: number },
): Shipment[] {
  return shipments.filter((s) => {
    if (!online(s, devices)) return false;
    if (!FLEET_BANDED.has(s.cargo)) return false;
    const nowBad = s.t > saved.max || s.t < saved.min;
    const willBad = s.t > next.max || s.t < next.min;
    return willBad && !nowBad;
  });
}
