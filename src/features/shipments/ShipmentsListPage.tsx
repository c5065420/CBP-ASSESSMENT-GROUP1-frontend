import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  useGetBreachesQuery,
  useGetDevicesQuery,
  useGetShipmentsQuery,
  useGetThresholdsQuery,
} from "../../api/coldlineApi";
import type { Breach } from "../../api/types";
import Card from "../../components/ui/Card";
import Kpi from "../../components/ui/Kpi";
import Pill from "../../components/ui/Pill";
import StatusPill from "../../components/ui/StatusPill";
import TemperatureBandChart from "../../components/charts/TemperatureBandChart";
import { hhmm } from "../../components/charts/chartUtils";
import { selectSimClock } from "../demo/simulationSlice";
import { useAppSelector } from "../../app/hooks";
import { selectIsAdmin } from "../auth/authSlice";
import {
  band as shipmentBand,
  freeDevices,
  online,
  route,
  statusOf,
} from "./shipmentUtils";
import useDialog from "../dialogs/useDialog";
import ShipmentDialogs from "./ShipmentDialogs";

const BREACH_BORDER: Record<string, string> = {
  TEMP_MAX: "#B3261E",
  TEMP_MIN: "#B3261E",
  TEMP_RECOVERED: "#0E7C66",
  RH_MAX: "#C8891B",
  SHOCK_MAX: "#C8891B",
};

const BREACH_TEXT: Record<string, string> = {
  TEMP_MAX: "#B3261E",
  TEMP_MIN: "#B3261E",
  TEMP_RECOVERED: "#0E7C66",
  RH_MAX: "#C8891B",
  SHOCK_MAX: "#C8891B",
};

function BreachFeedItem({ breach }: { breach: Breach }) {
  return (
    <div
      className="mb-2.5 rounded-[8px] border-l-[3px] bg-canvas px-3.5 py-3"
      style={{ borderLeftColor: BREACH_BORDER[breach.rule] ?? "#8CA0A9" }}
    >
      <div className="flex items-baseline gap-2.5">
        <time className="font-mono text-[11px] text-muted">
          {hhmm(breach.t)}
        </time>
        <span className="font-mono text-[12.5px] font-bold text-text">
          {breach.ship}
        </span>
      </div>
      <div
        className="mt-1 text-[12px] font-semibold"
        style={{ color: BREACH_TEXT[breach.rule] ?? "#5E7480" }}
      >
        {breach.detail}
      </div>
      <div className="mt-0.5 text-[10.5px] text-muted">
        {breach.rule} · {breach.outcome}
      </div>
    </div>
  );
}

/**
 * ShipmentsListPage — reproduces viewShipments() from coldline_prototype.html
 * (lines 875-944): KPI row, temperature chart with inline shipment select,
 * breach feed, and the active shipments table.
 */
export default function ShipmentsListPage() {
  const navigate = useNavigate();
  const isAdmin = useAppSelector(selectIsAdmin);
  const simClock = useAppSelector(selectSimClock);
  const { dialog, open, close } = useDialog();

  const { data: shipments = [], isLoading: shipmentsLoading } =
    useGetShipmentsQuery();
  const { data: devices = [] } = useGetDevicesQuery();
  const { data: breaches = [] } = useGetBreachesQuery();
  const { data: thresholds } = useGetThresholdsQuery();

  const fleetBand = useMemo<{ min: number; max: number; interval?: number }>(
    () => thresholds?.thresholds ?? { min: 2, max: 8 },
    [thresholds],
  );

  const [focusId, setFocusId] = useState<string>("");

  if (shipmentsLoading) {
    return <div className="text-[13px] text-muted">Loading shipments…</div>;
  }

  if (shipments.length === 0) {
    return (
      <>
        <Card title="Active shipments" cardsub="Nothing in transit">
          <div className="mt-4 rounded-[10px] border-[1.5px] border-dashed border-line bg-canvas px-5 py-[34px] text-center">
            <b className="block text-[14px]">No shipments yet</b>
            <p className="mx-auto mt-1.5 mb-4 max-w-[380px] text-[12px] leading-[1.6] text-muted">
              Create a shipment to start monitoring. You will need at least one
              registered device to bind to it.
            </p>
            {isAdmin ? (
              <button
                type="button"
                onClick={() => open("newShipment")}
                className="h-11 rounded-[7px] bg-ink px-5 font-semibold text-white transition-[filter] duration-[120ms] hover:brightness-110"
              >
                Create the first shipment
              </button>
            ) : (
              <p className="text-[12px] text-muted">
                Ask an Admin to create one.
              </p>
            )}
          </div>
        </Card>
        <ShipmentDialogs
          dialog={dialog}
          onClose={close}
          onCreated={(id) => navigate(`/shipments/${id}`)}
        />
      </>
    );
  }

  const inBandCount = shipments.filter(
    (s) => statusOf(s, devices, fleetBand).k === "IN BAND",
  ).length;
  const breachCount = shipments.filter(
    (s) => statusOf(s, devices, fleetBand).k === "BREACH",
  ).length;
  const notReportingCount = shipments.filter((s) => {
    const k = statusOf(s, devices, fleetBand).k;
    return k === "OFFLINE" || k === "NO DEVICE";
  }).length;
  const spareDevices = freeDevices(shipments, devices).length;

  const focus =
    shipments.find((s) => s.id === focusId) ??
    shipments.find((s) => statusOf(s, devices, fleetBand).k === "BREACH") ??
    shipments[0];

  const band = shipmentBand(focus, fleetBand);

  return (
    <div className="space-y-5">
      {/* KPI row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi
          value={String(shipments.length)}
          label="Active shipments"
          accent="var(--muted)"
          note={
            spareDevices
              ? `${spareDevices} spare device${spareDevices > 1 ? "s" : ""}`
              : "no spare devices"
          }
        />
        <Kpi
          value={String(inBandCount)}
          label="Inside the band"
          accent="var(--safe)"
          note="in band"
        />
        <Kpi
          value={String(breachCount)}
          label="Breaching now"
          accent="var(--crit)"
          note={breachCount ? "action needed" : "all clear"}
        />
        <Kpi
          value={String(notReportingCount)}
          label="Not reporting"
          accent="var(--warn)"
          note={notReportingCount ? "no telemetry" : "all reporting"}
        />
      </div>

      {/* Rowsplit: chart + breach feed */}
      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <Card
          title="Temperature"
          cardsub={`${focus.cargo} · band ${band.min}–${band.max} °C · every ${fleetBand.interval ?? 30}s`}
          actions={
            <>
              <select
                aria-label="Shipment shown in chart"
                value={focus.id}
                onChange={(e) => setFocusId(e.target.value)}
                className="h-[30px] rounded-[6px] border-[1.5px] border-line bg-surface px-2.5 font-mono text-[12px]"
              >
                {shipments.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.id}
                  </option>
                ))}
              </select>
              <Pill variant={breachCount ? "crit" : "safe"}>
                {breachCount
                  ? `${breachCount} EXCURSION${breachCount > 1 ? "S" : ""}`
                  : "ALL IN BAND"}
              </Pill>
            </>
          }
        >
          <TemperatureBandChart
            shipment={focus}
            band={band}
            intervalSeconds={fleetBand.interval ?? 30}
            clockSeconds={simClock}
          />
          <p className="mt-3 text-[10.5px] leading-[1.55] text-muted">
            Shaded region is the contracted safe band. Anything outside it is a
            breach.
          </p>
        </Card>

        <Card title="Breach feed">
          <div className="mt-3 max-h-[262px] overflow-auto">
            {breaches.length > 0 ? (
              breaches
                .slice(0, 8)
                .map((b) => <BreachFeedItem key={b.id} breach={b} />)
            ) : (
              <div className="rounded-[10px] border-[1.5px] border-dashed border-line bg-canvas px-3.5 py-6 text-center">
                <b className="block text-[14px]">No breaches</b>
                <p className="mt-1 text-[12px] leading-[1.6] text-muted">
                  Every shipment has stayed inside its band this session. Use{" "}
                  <b>Force temperature excursion</b> in the demo bar to trigger
                  one.
                </p>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Shipments table */}
      <Card
        title="Active shipments"
        cardsub="Select a row to open the detail view"
        actions={
          isAdmin ? (
            <button
              type="button"
              onClick={() => open("newShipment")}
              className="h-[34px] rounded-[7px] bg-ink px-3.5 text-[12.5px] font-semibold text-white transition-[filter] duration-[120ms] hover:brightness-110"
            >
              New shipment
            </button>
          ) : undefined
        }
      >
        <table className="mt-3.5 w-full border-collapse">
          <thead>
            <tr className="text-left text-[10px] tracking-[0.8px] text-faint">
              <th className="pb-2.5 border-b border-line font-bold">
                SHIPMENT
              </th>
              <th className="pb-2.5 border-b border-line font-bold">ROUTE</th>
              <th className="hidden pb-2.5 border-b border-line font-bold md:table-cell">
                CARGO
              </th>
              <th className="hidden pb-2.5 border-b border-line font-bold md:table-cell">
                DEVICE
              </th>
              <th className="pb-2.5 border-b border-line font-bold">TEMP</th>
              <th className="pb-2.5 border-b border-line font-bold">STATUS</th>
              {isAdmin && (
                <th className="pb-2.5 border-b border-line font-bold"></th>
              )}
            </tr>
          </thead>
          <tbody>
            {shipments.map((s) => {
              const st = statusOf(s, devices, fleetBand);
              const isOnline = online(s, devices);
              return (
                <tr
                  key={s.id}
                  onClick={() => navigate(`/shipments/${s.id}`)}
                  className="cursor-pointer text-[13px] hover:bg-canvas"
                >
                  <td className="border-b border-line py-[11px] font-mono font-bold text-text">
                    {s.id}
                  </td>
                  <td className="border-b border-line py-[11px]">{route(s)}</td>
                  <td className="hidden border-b border-line py-[11px] text-muted md:table-cell">
                    {s.cargo}
                  </td>
                  <td
                    className={`hidden border-b border-line py-[11px] font-mono md:table-cell ${
                      s.dev ? "text-muted" : "text-crit"
                    }`}
                  >
                    {s.dev ?? "unassigned"}
                  </td>
                  <td className="border-b border-line py-[11px] font-mono">
                    <b
                      className={st.k === "BREACH" ? "text-crit" : "text-text"}
                    >
                      {isOnline ? `${s.t.toFixed(1)} °C` : "—"}
                    </b>
                  </td>
                  <td className="border-b border-line py-[11px]">
                    <StatusPill status={st.k} />
                  </td>
                  {isAdmin && (
                    <td className="whitespace-nowrap border-b border-line py-[11px] text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          open("editShipment", s.id);
                        }}
                        className="px-0.5 text-[12px] font-semibold text-steel hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          open("deleteShipment", s.id);
                        }}
                        className="ml-2.5 px-0.5 text-[12px] font-semibold text-crit hover:underline"
                      >
                        Delete
                      </button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
      <ShipmentDialogs
        dialog={dialog}
        onClose={close}
        onCreated={(id) => navigate(`/shipments/${id}`)}
      />
    </div>
  );
}
