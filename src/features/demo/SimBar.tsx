import { useAppDispatch, useAppSelector } from "../../app/hooks";
import {
  selectSimulation,
  setForced,
  setTickMs,
  toggleRunning,
} from "./simulationSlice";
import { db } from "../../api/coldlineApi";
import { useGetShipmentsQuery } from "../../api/coldlineApi";
import { useToast } from "../../components/ui/toastContext";

/** Sim clock seconds -> HH:MM, matching hhmm() in the HTML. */
const hhmm = (seconds: number): string => {
  const h = Math.floor(seconds / 3600) % 24;
  const m = Math.floor(seconds / 60) % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
};

const SPEEDS: Array<{ ms: number; label: string }> = [
  { ms: 2000, label: "1× speed" },
  { ms: 800, label: "2.5× speed" },
  { ms: 300, label: "6× speed" },
];

/**
 * SimBar — ports #simbar from coldline_prototype.html (lines 267-276):
 * bottom-fixed ink bar with forced-excursion, offline toggle, pause/resume,
 * speed select and the live sim clock. Rendered by AppShell.
 */
export default function SimBar() {
  const dispatch = useAppDispatch();
  const { running, tickMs, clock, forcedShipmentId } =
    useAppSelector(selectSimulation);
  const { data: shipments = [] } = useGetShipmentsQuery();
  const { notify: toast } = useToast();

  const forced = Boolean(
    forcedShipmentId && shipments.some((s) => s.id === forcedShipmentId),
  );
  const selectedShipment =
    shipments.find((s) => s.id === forcedShipmentId) ?? shipments[0];

  const handleForce = () => {
    if (forcedShipmentId) {
      dispatch(setForced(null));
      toast("Excursion released", "Temperature returning to setpoint", "warn");
      return;
    }
    const target = selectedShipment;
    if (!target) {
      toast("No shipment selected", "Pick one first.", "warn");
      return;
    }
    dispatch(setForced(target.id));
    toast(
      "Forcing an excursion",
      `${target.id} will climb out of its band`,
      "warn",
    );
  };

  const handleOffline = () => {
    const s = selectedShipment;
    if (!s || !s.dev) {
      toast(
        "No device to toggle",
        "This shipment has no device assigned.",
        "warn",
      );
      return;
    }
    const device = db.devices.find((d) => d.id === s.dev);
    if (!device) return;
    const next = !device.online;
    device.online = next;
    toast(
      next ? "Device reconnected" : "Device disconnected",
      `${device.id} · simulated`,
      next ? "ok" : "warn",
    );
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-[100] flex flex-wrap items-center gap-3 bg-ink px-5 py-2.5 text-[12px] text-white">
      <span className="font-mono text-[11px] tracking-[1px] text-faint">
        DEMO CONTROLS
      </span>
      <button
        type="button"
        onClick={handleForce}
        className="h-[30px] rounded-[7px] bg-warn px-3 text-[12px] font-semibold text-[#2B1D02] transition-[filter] duration-[120ms] hover:brightness-110"
      >
        {forced ? "Stop forcing excursion" : "Force temperature excursion"}
      </button>
      <button
        type="button"
        onClick={handleOffline}
        className="h-[30px] rounded-[7px] border-[1.5px] border-line bg-surface px-3 text-[12px] font-semibold text-text transition-[filter] duration-[120ms] hover:bg-canvas"
      >
        Toggle device offline
      </button>
      <button
        type="button"
        onClick={() => dispatch(toggleRunning())}
        className="h-[30px] rounded-[7px] border-[1.5px] border-line bg-surface px-3 text-[12px] font-semibold text-text transition-[filter] duration-[120ms] hover:bg-canvas"
      >
        {running ? "Pause" : "Resume"}
      </button>
      <select
        aria-label="Simulation speed"
        value={tickMs}
        onChange={(e) => dispatch(setTickMs(Number(e.target.value)))}
        className="h-[30px] rounded-[6px] border-0 bg-surface px-2 text-[12px] text-text"
      >
        {SPEEDS.map((speed) => (
          <option key={speed.ms} value={speed.ms}>
            {speed.label}
          </option>
        ))}
      </select>
      <span className="ml-auto font-mono text-[11px] text-faint">
        sim clock {hhmm(clock)}
      </span>
    </div>
  );
}
