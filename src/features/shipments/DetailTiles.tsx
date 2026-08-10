import type { Device, Shipment, Thresholds } from "../../api/types";
import { hhmm } from "../../components/charts/chartUtils";
import { online } from "./shipmentUtils";

interface DetailTilesProps {
  shipment: Shipment;
  devices: Device[];
  thresholds: Thresholds;
  band: { min: number; max: number };
  statusLabel: string;
  clockSeconds: number;
}

/**
 * DetailTiles — the four readout tiles on the shipment detail page,
 * matching the .tiles markup in coldline_prototype.html (lines 946-1001).
 */
export default function DetailTiles({
  shipment,
  devices,
  thresholds,
  band,
  statusLabel,
  clockSeconds,
}: DetailTilesProps) {
  const isOnline = online(shipment, devices);

  const tempColor =
    statusLabel === "BREACH"
      ? "var(--crit)"
      : statusLabel === "OFFLINE" || statusLabel === "NO DEVICE"
        ? "var(--muted)"
        : "var(--safe)";
  const rhColor = !isOnline
    ? "var(--muted)"
    : shipment.rh > thresholds.rhMax
      ? "var(--warn)"
      : "var(--safe)";
  const shockColor = !isOnline
    ? "var(--muted)"
    : shipment.shock > thresholds.shockMax
      ? "var(--warn)"
      : "var(--safe)";

  const tile = (value: string, label: string, note: string, color: string) => (
    <div className="rounded-[10px] border border-line bg-surface p-[22px]">
      <div
        className="font-mono text-[26px] font-bold leading-none"
        style={{ color }}
      >
        {value}
      </div>
      <div className="mt-2 text-[12px] font-semibold text-text">{label}</div>
      <div className="mt-0.5 text-[10.5px] text-muted">{note}</div>
    </div>
  );

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {tile(
        isOnline ? `${shipment.t.toFixed(1)} °C` : "—",
        "Temperature",
        `band ${band.min}–${band.max} °C`,
        tempColor,
      )}
      {tile(
        isOnline ? `${shipment.rh.toFixed(0)} %` : "—",
        "Humidity",
        `max ${thresholds.rhMax}%`,
        rhColor,
      )}
      {tile(
        isOnline ? `${shipment.shock.toFixed(1)} g` : "—",
        "Shock peak",
        `max ${thresholds.shockMax} g`,
        shockColor,
      )}
      {tile(
        isOnline ? hhmm(clockSeconds) : "—",
        "Last GPS fix",
        isOnline ? "M1 J34 southbound" : "no fix",
        "var(--muted)",
      )}
    </div>
  );
}
