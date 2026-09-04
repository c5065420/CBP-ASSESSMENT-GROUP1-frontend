import type { ThresholdConfig } from "../../api/types";

export interface DraftValues {
  minimum_temperature: string;
  maximum_temperature: string;
  maximum_humidity: string;
  maximum_shock: string;
}

export interface ParsedDraft {
  minimum_temperature: number;
  maximum_temperature: number;
  maximum_humidity: number;
  maximum_shock: number;
}

/** Current saved values as the form should display them. */
export function thCurrent(settings: ThresholdConfig): DraftValues {
  return {
    minimum_temperature: String(settings.minimum_temperature),
    maximum_temperature: String(settings.maximum_temperature),
    maximum_humidity: String(settings.maximum_humidity),
    maximum_shock: String(settings.maximum_shock),
  };
}

export function parseDraft(draft: DraftValues): ParsedDraft {
  return {
    minimum_temperature: parseFloat(draft.minimum_temperature),
    maximum_temperature: parseFloat(draft.maximum_temperature),
    maximum_humidity: parseFloat(draft.maximum_humidity),
    maximum_shock: parseFloat(draft.maximum_shock),
  };
}

/** Whether the draft differs from the saved values. */
export function thDirty(
  draft: DraftValues,
  settings: ThresholdConfig,
): boolean {
  const current = thCurrent(settings);
  return (Object.keys(current) as Array<keyof DraftValues>).some(
    (key) => parseFloat(draft[key]) !== parseFloat(current[key]),
  );
}

/**
 * Validate the parsed draft, returning a user-facing error message or null.
 * Mirrors the backend's own validation (ThresholdConfigSerializer) so the
 * user sees the same rule client-side before the round trip.
 */
export function thValidate(v: ParsedDraft): string | null {
  if (Object.values(v).some(Number.isNaN))
    return "Every field must be a number.";
  if (v.minimum_temperature >= v.maximum_temperature)
    return `Minimum (${v.minimum_temperature}) must be below maximum (${v.maximum_temperature}).`;
  if (v.maximum_humidity < 0 || v.maximum_humidity > 100)
    return "Maximum humidity must be between 0 and 100%.";
  if (v.maximum_shock < 0) return "Maximum shock must not be negative.";
  return null;
}
