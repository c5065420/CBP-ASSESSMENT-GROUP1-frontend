import { useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  useGetBreachesQuery,
  useGetDevicesQuery,
  useGetShipmentsQuery,
  useGetThresholdsQuery,
  useAcknowledgeBreachMutation,
  useSetCoolingRelayMutation,
  useSoundBuzzerMutation,
} from "../../api/coldlineApi";
import Banner from "../../components/ui/Banner";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import TemperatureBandChart from "../../components/charts/TemperatureBandChart";
import { hhmm } from "../../components/charts/chartUtils";
import { useToast } from "../../components/ui/toastContext";
import { useAppSelector } from "../../app/hooks";
import { selectIsAdmin } from "../auth/authSlice";
import { selectSimClock } from "../demo/simulationSlice";
import DetailTiles from "./DetailTiles";
import { band as shipmentBand, online, route, statusOf } from "./shipmentUtils";
import useDialog from "../dialogs/useDialog";
import ShipmentDialogs from "./ShipmentDialogs";
import type { Breach, Shipment } from "../../api/types";

/** Dot colour per breach rule, matching the HTML's per-event `cls`. */
const RULE_DOT: Record<string, string> = {
  TEMP_MAX: "#B3261E",
  TEMP_MIN: "#B3261E",
  TEMP_RECOVERED: "#0E7C66",
  RH_MAX: "#C8891B",
  SHOCK_MAX: "#C8891B",
};

function EventTimeline({
  breaches,
  clockSeconds,
}: {
  breaches: Breach[];
  clockSeconds: number;
}) {
  if (breaches.length === 0) {
    return (
      <ul className="mt-3 space-y-0">
        <li className="flex items-baseline gap-3 py-1.5 text-[12.5px]">
          <span
            className="h-[9px] w-[9px] flex-none rounded-full"
            style={{ background: "#0E7C66" }}
          />
          <time className="w-[52px] flex-none font-mono text-[11.5px] text-muted">
            {hhmm(clockSeconds)}
          </time>
          <span>No events recorded for this shipment.</span>
        </li>
      </ul>
    );
  }

  return (
    <ul className="mt-3 space-y-0">
      {breaches.map((breach) => (
        <li
          key={breach.id}
          className="flex items-baseline gap-3 py-1.5 text-[12.5px]"
        >
          <span
            className="h-[9px] w-[9px] flex-none rounded-full"
            style={{ background: RULE_DOT[breach.rule] ?? "#8CA0A9" }}
          />
          <time className="w-[52px] flex-none font-mono text-[11.5px] text-muted">
            {hhmm(breach.t)}
          </time>
          <span>
            <b>{breach.rule}</b> · {breach.detail}
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * ShipmentDetailPage — reproduces viewDetail() from coldline_prototype.html
 * (lines 946-1001): status banner, KPI tiles, temperature history + cooling
 * control rowsplit, and the event timeline. Actuation buttons call the
 * matching RTK Query mutations.
 */
export default function ShipmentDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const isAdmin = useAppSelector(selectIsAdmin);
  const simClock = useAppSelector(selectSimClock);
  const { notify: toast } = useToast();
  const { dialog, open, close } = useDialog();

  const { data: shipments = [], isLoading: shipmentsLoading } =
    useGetShipmentsQuery();
  const { data: devices = [] } = useGetDevicesQuery();
  const { data: thresholds, isLoading: thresholdsLoading } =
    useGetThresholdsQuery();
  const { data: breaches = [] } = useGetBreachesQuery();

  const [setCoolingRelay, { isLoading: relayLoading }] =
    useSetCoolingRelayMutation();
  const [soundBuzzer, { isLoading: buzzerLoading }] = useSoundBuzzerMutation();
  const [acknowledgeBreach, { isLoading: ackLoading }] =
    useAcknowledgeBreachMutation();

  const shipment = shipments.find((ship) => ship.id === id);
  const statusInfo = shipment
    ? statusOf(shipment, devices, thresholds?.thresholds ?? { min: 2, max: 8 })
    : null;
  const isOnline = shipment ? online(shipment, devices) : false;

  const band = useMemo(
    () =>
      shipmentBand(
        shipment ?? ({} as Shipment),
        thresholds?.thresholds ?? { min: 2, max: 8 },
      ),
    [shipment, thresholds],
  );

  const breachesForShipment = useMemo(
    () => breaches.filter((breach) => breach.ship === id),
    [breaches, id],
  );
  const activeBreach = breachesForShipment.find(
    (breach) => breach.status === "ACTIVE",
  );

  const handleRelayToggle = async () => {
    if (!shipment) return;
    try {
      await setCoolingRelay({
        shipmentId: shipment.id,
        engaged: !shipment.relay,
      }).unwrap();
      toast(
        `Relay ${shipment.relay ? "disengaged" : "engaged"}`,
        `Cooling relay ${shipment.relay ? "turned off" : "turned on"} for ${shipment.id}.`,
        shipment.relay ? "ok" : "warn",
      );
    } catch {
      toast("Relay command failed", "Please try again.", "err");
    }
  };

  const handleBuzzer = async () => {
    if (!shipment) return;
    try {
      await soundBuzzer({ shipmentId: shipment.id }).unwrap();
      toast(
        "Buzzer sounded",
        "10 second alert on " + (shipment.dev ?? shipment.id),
        "ok",
      );
    } catch {
      toast("Buzzer failed", "Please try again.", "err");
    }
  };

  const handleAcknowledge = async () => {
    if (!shipment || !activeBreach) return;
    try {
      await acknowledgeBreach({ shipmentId: shipment.id }).unwrap();
      toast("Breach acknowledged", `${shipment.id} flagged as seen`, "ok");
    } catch {
      toast("Acknowledge failed", "No active breach to acknowledge.", "err");
    }
  };

  if (shipmentsLoading || thresholdsLoading) {
    return (
      <div className="text-[13px] text-muted">Loading shipment details…</div>
    );
  }

  if (!shipment) {
    return (
      <div className="space-y-4">
        <EmptyState
          title="No shipment selected"
          body="Pick one from the Shipments list."
          action={{
            label: "Go to Shipments",
            onClick: () => navigate("/shipments"),
          }}
        />
      </div>
    );
  }

  const status = statusInfo?.k ?? "NO DEVICE";
  const thresholdDefaults = {
    min: 2,
    max: 8,
    rhMax: 70,
    shockMax: 1.5,
    interval: 30,
  };

  return (
    <div className="space-y-5">
      <p className="m-0 text-[12px] text-muted">Shipments / {shipment.id}</p>

      {/* Status banner */}
      {status === "BREACH" ? (
        <Banner
          variant="crit"
          title="Temperature outside the safe band"
          body={`${shipment.t.toFixed(1)} °C against a ${band.min}–${band.max} °C band. ${shipment.relay ? "Cooling relay engaged automatically." : "Cooling withheld — this is an under-temperature breach."}`}
          action={
            isAdmin
              ? {
                  label: ackLoading ? "Acknowledging…" : "Acknowledge",
                  onClick: handleAcknowledge,
                }
              : undefined
          }
        />
      ) : status === "OFFLINE" ? (
        <Banner
          variant="warn"
          title="Device not reporting"
          body={`${shipment.dev} has sent no telemetry. The reading below is stale and no rules can fire.`}
          action={
            isAdmin && shipment.dev
              ? {
                  label: "Inspect device",
                  onClick: () => navigate("/devices"),
                }
              : undefined
          }
        />
      ) : status === "NO DEVICE" ? (
        <Banner
          variant="warn"
          title="No device assigned"
          body="This shipment has no telemetry source. Assign one to begin monitoring."
          action={
            isAdmin
              ? {
                  label: "Assign device",
                  onClick: () => open("editShipment", shipment.id),
                }
              : undefined
          }
        />
      ) : (
        <Banner
          variant="safe"
          title="Inside the safe band"
          body={`All readings within contracted limits for ${shipment.cargo.toLowerCase()}.`}
        />
      )}

      {/* Tiles */}
      <DetailTiles
        shipment={shipment}
        devices={devices}
        thresholds={thresholds?.thresholds ?? thresholdDefaults}
        band={band}
        statusLabel={status}
        clockSeconds={simClock}
      />

      {/* Rowsplit: temperature history + cooling control */}
      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <Card
          title="Temperature history"
          cardsub={`${route(shipment)} · ${shipment.cargo} · ${shipment.dev ?? "no device"}`}
          actions={
            isAdmin ? (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => open("editShipment", shipment.id)}
              >
                Edit shipment
              </Button>
            ) : undefined
          }
        >
          <TemperatureBandChart
            shipment={shipment}
            band={band}
            intervalSeconds={thresholds?.thresholds.interval ?? 30}
            clockSeconds={simClock}
            height={240}
          />
        </Card>

        <Card title="Cooling control" className="border-t-[3px] border-t-warn">
          <div className="text-[11.5px] text-muted">
            Sends a direct method via Azure IoT Hub.
          </div>

          <div
            className={`mt-3.5 rounded-[8px] p-3.5 ${
              shipment.relay ? "bg-warn-bg" : "bg-safe-bg"
            }`}
          >
            <div className="text-[11.5px] font-semibold text-muted">Relay</div>
            <div
              className={`font-mono text-[15px] font-bold tracking-[1px] ${
                shipment.relay ? "text-warn" : "text-safe"
              }`}
            >
              {shipment.relay ? "ENGAGED" : "IDLE"}
            </div>
          </div>

          {isAdmin ? (
            <>
              <Button
                wide
                variant={shipment.relay ? "danger" : "warn"}
                className="mt-3.5"
                onClick={handleRelayToggle}
                disabled={!isOnline || relayLoading}
              >
                {shipment.relay
                  ? "Disengage cooling relay"
                  : "Engage cooling relay"}
              </Button>
              <Button
                wide
                variant="ghost"
                className="mt-2.5"
                onClick={handleBuzzer}
                disabled={!isOnline || buzzerLoading}
              >
                Sound buzzer for 10 s
              </Button>
              {!isOnline && (
                <p className="mt-3 text-[10.5px] leading-[1.55] text-warn">
                  Controls are disabled while the device is not reporting — a
                  command would never reach it.
                </p>
              )}
              <p className="mt-3 text-[10.5px] leading-[1.55] text-muted">
                Every command is written to the audit log with your user ID.
              </p>
            </>
          ) : (
            <div className="mt-3.5 rounded-[8px] border-l-[3px] border-warn bg-warn-bg px-4 py-3">
              <b className="block text-[13px] text-warn">Admin role required</b>
              <small className="text-[11.5px] text-muted">
                Your account can view telemetry but cannot send actuation
                commands.
              </small>
            </div>
          )}
        </Card>
      </div>

      {/* Event timeline */}
      <Card title="Event timeline">
        <EventTimeline
          breaches={breachesForShipment.slice(0, 6)}
          clockSeconds={simClock}
        />
      </Card>

      <ShipmentDialogs
        dialog={dialog}
        onClose={close}
        onCreated={(newId) => navigate(`/shipments/${newId}`)}
      />
    </div>
  );
}
