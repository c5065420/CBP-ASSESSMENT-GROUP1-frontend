import { CARGO } from "../../api/fixtures";
import type { Device, Shipment, ShipmentStatus } from "../../api/types";

/** Fletcher-banded cargo types governed by the editable fleet band. */
export const FLEET_BANDED = new Set(["Vaccine consignment", "Pharmaceutical"]);

export const route = (s: Shipment): string => `${s.from} → ${s.to}`;

export const cargoSpec = (name: string) =>
  CARGO.find((c) => c.v === name) ?? CARGO[0];

/** Per-shipment band: cargo type wins; the fleet band governs vaccine/pharma. */
export function band(
  s: Shipment,
  fleet: { min: number; max: number } = { min: 2, max: 8 },
): { min: number; max: number } {
  const c = cargoSpec(s.cargo);
  return FLEET_BANDED.has(c.v)
    ? { min: fleet.min, max: fleet.max }
    : { min: c.min, max: c.max };
}

export const shipmentUsing = (shipments: Shipment[], devId: string | null) =>
  devId ? shipments.find((s) => s.dev === devId) : undefined;

export const freeDevices = (shipments: Shipment[], devices: Device[]) =>
  devices.filter((d) => !shipmentUsing(shipments, d.id));

/** A shipment is "online" when it has a device that is currently reporting. */
export const online = (s: Shipment, devices: Device[]): boolean => {
  if (!s.dev) return false;
  const device = devices.find((d) => d.id === s.dev);
  return Boolean(device && device.online);
};

export interface StatusInfo {
  k: ShipmentStatus;
}

export function statusOf(
  s: Shipment,
  devices: Device[],
  fleet: { min: number; max: number },
): StatusInfo {
  if (!s.dev) return { k: "NO DEVICE" };
  if (!online(s, devices)) return { k: "OFFLINE" };
  const b = band(s, fleet);
  if (s.t > b.max || s.t < b.min) return { k: "BREACH" };
  return { k: "IN BAND" };
}
