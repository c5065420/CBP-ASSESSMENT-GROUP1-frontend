/** Coldline domain types — ported from the shapes in coldline_prototype.html. */

export type Role = "Admin" | "User";

export type BreachRule =
  | "TEMP_MAX"
  | "TEMP_MIN"
  | "TEMP_RECOVERED"
  | "RH_MAX"
  | "SHOCK_MAX";

export type BreachStatus = "ACTIVE" | "RECOVERED" | "ACKNOWLEDGED";

export type ShipmentStatus = "IN BAND" | "BREACH" | "OFFLINE" | "NO DEVICE";

export interface CargoSpec {
  v: string;
  min: number;
  max: number;
  seed: number;
}

export interface Shipment {
  id: string;
  from: string;
  to: string;
  dev: string | null;
  cargo: string;
  t: number;
  rh: number;
  shock: number;
  relay: boolean;
  autoRelay: boolean;
  series: number[];
  breaching: boolean;
}

export interface Device {
  id: string;
  fw: string;
  batt: number;
  online: boolean;
}

export interface User {
  u: string;
  name: string;
  role: Role;
}

export interface Breach {
  id: string;
  /** Sim clock seconds at which the event fired. */
  t: number;
  ship: string;
  rule: BreachRule;
  detail: string;
  status: BreachStatus;
  /** Human-readable outcome copy, e.g. "Relay engaged". */
  outcome: string;
}

export interface AuditEntry {
  t: number;
  who: string;
  role: Role;
  action: string;
  target: string;
}

export interface Thresholds {
  min: number;
  max: number;
  rhMax: number;
  shockMax: number;
  interval: number;
}

export interface ThresholdSettings {
  thresholds: Thresholds;
  hysteresis: number;
}
