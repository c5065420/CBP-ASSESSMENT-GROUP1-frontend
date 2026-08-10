import type {
  AuditEntry,
  Breach,
  CargoSpec,
  Device,
  Shipment,
  ThresholdSettings,
  User,
} from "./types";

/** Cargo band specs — ported from CARGO in coldline_prototype.html. */
export const CARGO: CargoSpec[] = [
  { v: "Vaccine consignment", min: 2, max: 8, seed: 4.6 },
  { v: "Chilled produce", min: 0, max: 5, seed: 3.2 },
  { v: "Dairy", min: 1, max: 6, seed: 4.0 },
  { v: "Pharmaceutical", min: 2, max: 8, seed: 5.0 },
  { v: "Frozen", min: -25, max: -15, seed: -20 },
];

/** Edge-device firmware versions — ported from FIRMWARE. */
export const FIRMWARE = ["v1.4.2", "v1.4.0", "v1.3.8"];

/**
 * The HTML pre-fills every shipment's series before first render
 * (S.shipments.forEach -> 40 points of a random walk around t).
 */
function buildSeries(start: number): number[] {
  const series: number[] = [];
  for (let i = 0; i < 40; i += 1) {
    series.push(+(start + (Math.random() - 0.5) * 0.6).toFixed(2));
  }
  return series;
}

const RAW_SHIPMENTS: Array<Omit<Shipment, "series">> = [
  {
    id: "SH-2418",
    from: "Sheffield",
    to: "Leeds",
    dev: "pi-edge-01",
    cargo: "Vaccine consignment",
    t: 4.4,
    rh: 58,
    shock: 0.3,
    relay: false,
    autoRelay: false,
    breaching: false,
  },
  {
    id: "SH-2402",
    from: "Sheffield",
    to: "Hull",
    dev: "pi-edge-02",
    cargo: "Chilled produce",
    t: 3.1,
    rh: 62,
    shock: 0.4,
    relay: false,
    autoRelay: false,
    breaching: false,
  },
  {
    id: "SH-2397",
    from: "Rotherham",
    to: "York",
    dev: "pi-edge-03",
    cargo: "Dairy",
    t: 4.0,
    rh: 55,
    shock: 0.2,
    relay: false,
    autoRelay: false,
    breaching: false,
  },
  {
    id: "SH-2381",
    from: "Sheffield",
    to: "Derby",
    dev: null,
    cargo: "Vaccine consignment",
    t: 5.0,
    rh: 60,
    shock: 0.3,
    relay: false,
    autoRelay: false,
    breaching: false,
  },
];

/** Initial shipments, each with a pre-filled 40-point temperature series. */
export const SEED_SHIPMENTS: Shipment[] = RAW_SHIPMENTS.map((s) => ({
  ...s,
  series: buildSeries(s.t),
}));

export const SEED_DEVICES: Device[] = [
  { id: "pi-edge-01", fw: "v1.4.2", batt: 82, online: true },
  { id: "pi-edge-02", fw: "v1.4.2", batt: 77, online: true },
  { id: "pi-edge-03", fw: "v1.4.0", batt: 64, online: true },
  { id: "pi-edge-04", fw: "v1.3.8", batt: 19, online: false },
];

export const SEED_USERS: User[] = [
  { u: "u.akpoguma", name: "Akpoguma Ufuoma", role: "Admin" },
  { u: "t.ajayi", name: "Ajayi Tobi", role: "Admin" },
  { u: "o.oladapo", name: "Onayemi Oladapo", role: "Admin" },
  { u: "d.oni", name: "Oni Damilola", role: "User" },
  { u: "a.victor", name: "Abbah Victor", role: "User" },
];

/** Breach and audit logs start empty, exactly like the prototype. */
export const SEED_BREACHES: Breach[] = [];
export const SEED_AUDIT: AuditEntry[] = [];

export const SEED_THRESHOLDS: ThresholdSettings = {
  thresholds: { min: 2, max: 8, rhMax: 70, shockMax: 1.5, interval: 30 },
  hysteresis: 1.0,
};

/** Fresh deep copies — the prototype queryFn store mutates these freely. */
export function createInitialState() {
  return {
    shipments: SEED_SHIPMENTS.map((s) => ({ ...s, series: [...s.series] })),
    devices: SEED_DEVICES.map((d) => ({ ...d })),
    users: SEED_USERS.map((u) => ({ ...u })),
    breaches: [] as Breach[],
    audit: [] as AuditEntry[],
    thresholds: { ...SEED_THRESHOLDS.thresholds },
    hysteresis: SEED_THRESHOLDS.hysteresis,
    /** Sim clock seconds from midnight, kept in sync by SimulationProvider. */
    simClock: 8 * 3600,
  };
}
