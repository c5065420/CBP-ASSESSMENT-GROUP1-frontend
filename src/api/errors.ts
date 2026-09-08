/**
 * Pulls the first message DRF returned for a given field out of a failed
 * RTK Query mutation's error, e.g. {"email": ["This field is required."]}.
 */
export function fieldError(error: unknown, field: string): string | undefined {
  if (!error || typeof error !== "object" || !("data" in error)) return undefined;
  const data = (error as { data?: unknown }).data;
  if (!data || typeof data !== "object") return undefined;

  const value = (data as Record<string, unknown>)[field];
  if (Array.isArray(value) && typeof value[0] === "string") return value[0];
  if (typeof value === "string") return value;
  return undefined;
}

/** Falls back to DRF's {"detail": "..."} / non_field_errors, then a generic message. */
export function formError(error: unknown, fallback: string): string {
  return fieldError(error, "detail") ?? fieldError(error, "non_field_errors") ?? fallback;
}
