import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import {
  advanceClock,
  clearForcedIfMissing,
  selectSimulation,
} from "./simulationSlice";
import type { AppDispatch } from "../../app/store";
import { coldlineApi, db } from "../../api/coldlineApi";
import { CARGO } from "../../api/fixtures";
import type { Shipment } from "../../api/types";

/**
 * SimulationProvider — drives the prototype's live-data tick loop.
 *
 * Approach: the RTK Query fixture store (`db` from coldlineApi) is treated as
 * the single source of truth — exactly as the HTML mutates its `S` object.
 * Each tick we mutate `db`, then dispatch `coldlineApi.util.invalidateTags`
 * so the affected queries are refetched and every subscribed component
 * re-renders. The Redux simulationSlice holds UI-level sim state: the clock,
 * running flag, tick speed, and the forced-excursion target.
 *
 * If a real backend (Django + Azure IoT Hub telemetry) is wired later, drop
 * this provider and use RTK Query polling instead.
 */
let breachSeq = 0;

function cargoBand(shipment: Shipment): { min: number; max: number } {
  const c = CARGO.find((cargo) => cargo.v === shipment.cargo) ?? CARGO[0];
  if (c.v === "Vaccine consignment" || c.v === "Pharmaceutical") {
    return { min: db.thresholds.min, max: db.thresholds.max };
  }
  return { min: c.min, max: c.max };
}

function online(shipment: Shipment): boolean {
  if (!shipment.dev) return false;
  const device = db.devices.find((d) => d.id === shipment.dev);
  return Boolean(device && device.online);
}

/** Port of tick() from coldline_prototype.html (lines 532-581). */
function runTick(dispatch: AppDispatch, forcedShipmentId: string | null): void {
  const thresholds = db.thresholds;

  db.shipments.forEach((s) => {
    if (!online(s)) return;
    const b = cargoBand(s);
    const c = CARGO.find((cargo) => cargo.v === s.cargo) ?? CARGO[0];

    let drift = (Math.random() - 0.5) * 0.5;
    if (forcedShipmentId === s.id) drift += 0.85;
    if (s.relay) drift -= 0.55;
    if (!s.relay && forcedShipmentId !== s.id) drift += (c.seed - s.t) * 0.06;
    s.t = +Math.max(c.seed - 26, Math.min(c.seed + 12, s.t + drift)).toFixed(2);
    s.rh = +Math.max(
      35,
      Math.min(90, s.rh + (Math.random() - 0.5) * 1.6),
    ).toFixed(1);
    s.shock = +Math.max(
      0,
      Math.min(3, s.shock + (Math.random() - 0.55) * 0.25),
    ).toFixed(2);
    s.series.push(s.t);
    if (s.series.length > 40) s.series.shift();

    const over = s.t > b.max;
    const under = s.t < b.min;

    if ((over || under) && !s.breaching) {
      s.breaching = true;
      const delta = over ? s.t - b.max : b.min - s.t;
      // Cooling only helps an OVER-temperature breach. Actuating on an
      // under-temperature breach would drive the cargo colder still.
      if (over && !s.relay) {
        s.relay = true;
        s.autoRelay = true;
      }
      db.breaches.unshift({
        id: `${s.id}-${db.simClock}-${s.series.length}-${breachSeq++}`,
        t: db.simClock,
        ship: s.id,
        rule: over ? "TEMP_MAX" : "TEMP_MIN",
        detail: `${s.t.toFixed(1)} °C · ${delta.toFixed(1)} ${over ? "over max" : "under min"}`,
        status: "ACTIVE",
        outcome: over ? "Relay engaged" : "Cooling withheld — manual review",
      });
    }

    if (!over && !under && s.breaching) {
      s.breaching = false;
      db.breaches.unshift({
        id: `${s.id}-${db.simClock}-rec-${breachSeq++}`,
        t: db.simClock,
        ship: s.id,
        rule: "TEMP_RECOVERED",
        detail: `${s.t.toFixed(1)} °C · back inside the band`,
        status: "RECOVERED",
        outcome: "Cleared",
      });
    }

    // Hysteresis: release an auto-engaged relay only once well inside the band.
    if (s.relay && s.autoRelay && s.t < b.max - db.hysteresis) {
      s.relay = false;
      s.autoRelay = false;
    }

    if (s.rh > thresholds.rhMax && Math.random() < 0.04) {
      db.breaches.unshift({
        id: `${s.id}-${db.simClock}-rh-${breachSeq++}`,
        t: db.simClock,
        ship: s.id,
        rule: "RH_MAX",
        detail: `Humidity ${s.rh.toFixed(0)}%`,
        status: "ACTIVE",
        outcome: "Logged",
      });
    }

    if (s.shock > thresholds.shockMax && Math.random() < 0.25) {
      db.breaches.unshift({
        id: `${s.id}-${db.simClock}-sh-${breachSeq++}`,
        t: db.simClock,
        ship: s.id,
        rule: "SHOCK_MAX",
        detail: `Shock ${s.shock.toFixed(1)} g`,
        status: "ACTIVE",
        outcome: "Logged",
      });
    }
  });

  if (db.breaches.length > 60) db.breaches.length = 60;

  // Refetch the affected queries so every subscribed component re-renders.
  dispatch(coldlineApi.util.invalidateTags(["Shipments", "Breaches"]));
}

export default function SimulationProvider({
  children,
}: {
  children: ReactNode;
}) {
  const dispatch = useAppDispatch();
  const { running, tickMs, clock, forcedShipmentId } =
    useAppSelector(selectSimulation);

  // Mirror the slice into a ref so the interval closure always sees fresh
  // values without re-creating the timer on every micro-change.
  const simRef = useRef({ forcedShipmentId });
  simRef.current = { forcedShipmentId };

  // Keep the api-side clock timestamp in sync for audit/breach entries.
  useEffect(() => {
    db.simClock = clock;
  }, [clock]);

  // Tick loop.
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      dispatch(advanceClock(db.thresholds.interval));
      runTick(dispatch, simRef.current.forcedShipmentId);
      dispatch(clearForcedIfMissing(db.shipments.map((ship) => ship.id)));
    }, tickMs);
    return () => window.clearInterval(id);
  }, [running, tickMs, dispatch]);

  return <>{children}</>;
}
