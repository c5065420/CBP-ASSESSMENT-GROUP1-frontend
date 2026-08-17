import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { createInitialState } from "./fixtures";
import type { RootState } from "../app/store";
import type {
  AuditEntry,
  Breach,
  Device,
  Role,
  Shipment,
  ThresholdSettings,
  User,
} from "./types";

/**
 * Shape returned by the real Django backend's singleton ThresholdConfig.
 * The backend has no `interval` (sample rate) or `hysteresis` field, so
 * those two are held locally — see UNSUPPORTED_* below.
 */
interface BackendThresholdConfig {
  minimum_temperature: number;
  maximum_temperature: number;
  maximum_humidity: number;
  maximum_shock: number;
  actuation_enabled: boolean;
  updated_at: string;
}

/** The backend doesn't persist a sample interval or relay hysteresis yet;
 * the fleet-band form shows these as read-only until it does. */
const UNSUPPORTED_SAMPLE_INTERVAL_S = 30;
const UNSUPPORTED_HYSTERESIS_C = 1;

function fromBackendThresholds(raw: BackendThresholdConfig): ThresholdSettings {
  return {
    thresholds: {
      min: raw.minimum_temperature,
      max: raw.maximum_temperature,
      rhMax: raw.maximum_humidity,
      shockMax: raw.maximum_shock,
      interval: UNSUPPORTED_SAMPLE_INTERVAL_S,
    },
    hysteresis: UNSUPPORTED_HYSTERESIS_C,
  };
}

/**
 * The prototype fixture store.
 *
 * The Django backend has no shipment/device/user/audit model, so those
 * endpoints still resolve from this in-memory copy of the HTML seed data via
 * `queryFn` (with a small artificial delay). `getThresholds`/
 * `updateThresholds`/`resetThresholds` and `login` hit the real backend
 * through `fetchBaseQuery` — see the comment above `backendBaseUrl` below.
 * Fold the rest in here once the backend grows the matching resources.
 */
export const db = createInitialState();

/**
 * Prototype simulation clock (S.clock = 8 * 3600 in the HTML), held in a
 * mutable object so the SimulationProvider can advance it and `audit()`
 * timestamps stay in sync.
 */
export const simClock = { value: 8 * 3600 };

/** Artificial latency so loading states behave like a real API. */
const delay = (ms = 220) => new Promise((resolve) => setTimeout(resolve, ms));

function audit(action: string, target: string): void {
  db.audit.unshift({
    t: simClock.value,
    who: "u.akpoguma",
    role: "Admin",
    action,
    target: target || "—",
  });
  if (db.audit.length > 80) db.audit.pop();
}

type CsvRow = string[];

const backendBaseUrl =
  import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000";

export const coldlineApi = createApi({
  reducerPath: "coldlineApi",
  baseQuery: fetchBaseQuery({
    baseUrl: `${backendBaseUrl}/api`,
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as RootState).auth.token;
      if (token) headers.set("Authorization", `Token ${token}`);
      return headers;
    },
  }),
  tagTypes: [
    "Shipments",
    "Devices",
    "Breaches",
    "Thresholds",
    "Users",
    "Audit",
  ],
  endpoints: (build) => ({
    // ------------------------------------------------------------------ //
    // Queries
    // ------------------------------------------------------------------ //
    getUsers: build.query<User[], void>({
      queryFn: async () => {
        await delay();
        return { data: db.users.map((u) => ({ ...u })) };
      },
      providesTags: ["Users"],
    }),
    getShipments: build.query<Shipment[], void>({
      queryFn: async () => {
        await delay();
        return {
          data: db.shipments.map((s) => ({ ...s, series: [...s.series] })),
        };
      },
      providesTags: ["Shipments"],
    }),
    getDevices: build.query<Device[], void>({
      queryFn: async () => {
        await delay();
        return { data: db.devices.map((d) => ({ ...d })) };
      },
      providesTags: ["Devices"],
    }),
    getBreaches: build.query<Breach[], void>({
      queryFn: async () => {
        await delay();
        return { data: db.breaches.map((b) => ({ ...b })) };
      },
      providesTags: ["Breaches"],
    }),
    getThresholds: build.query<ThresholdSettings, void>({
      query: () => "/thresholds/",
      transformResponse: fromBackendThresholds,
      providesTags: ["Thresholds"],
    }),
    getAuditLog: build.query<AuditEntry[], void>({
      queryFn: async () => {
        await delay();
        return { data: db.audit.map((a) => ({ ...a })) };
      },
      providesTags: ["Audit"],
    }),
    /** Resolves the signed-in identity. Defaults to the prototype's Admin. */
    getMe: build.query<{ user: string; role: Role }, void>({
      queryFn: async () => {
        await delay();
        return { data: { user: "u.akpoguma", role: "Admin" } };
      },
    }),

    // ------------------------------------------------------------------ //
    // Auth
    // ------------------------------------------------------------------ //
    /** Real login against the Django backend's token-auth endpoint. */
    login: build.mutation<
      { token: string; username: string; role: Role },
      { username: string; password: string }
    >({
      query: (credentials) => ({
        url: "/auth/login/",
        method: "POST",
        body: credentials,
      }),
    }),

    // ------------------------------------------------------------------ //
    // Shipment mutations
    // ------------------------------------------------------------------ //
    createShipment: build.mutation<
      Shipment,
      Omit<Shipment, "series" | "breaching">
    >({
      queryFn: async (args) => {
        await delay();
        const created: Shipment = {
          ...args,
          breaching: false,
          series: Array.from(
            { length: 40 },
            () => +(args.t + (Math.random() - 0.5) * 0.6).toFixed(2),
          ),
        };
        db.shipments.push(created);
        audit("shipment.create", created.id);
        return { data: { ...created, series: [...created.series] } };
      },
      invalidatesTags: ["Shipments", "Audit"],
    }),
    updateShipment: build.mutation<
      Shipment,
      Pick<Shipment, "id"> & Partial<Omit<Shipment, "id" | "series">>
    >({
      queryFn: async (args) => {
        await delay();
        const found = db.shipments.find((s) => s.id === args.id);
        if (!found)
          return { error: { status: 404, data: "Shipment not found" } };
        const { id: _id, ...patch } = args;
        Object.assign(found, patch);
        audit("shipment.update", found.id);
        return { data: { ...found, series: [...found.series] } };
      },
      invalidatesTags: ["Shipments", "Audit"],
    }),
    deleteShipment: build.mutation<void, string>({
      queryFn: async (id) => {
        await delay();
        const index = db.shipments.findIndex((s) => s.id === id);
        if (index === -1)
          return { error: { status: 404, data: "Shipment not found" } };
        db.shipments.splice(index, 1);
        audit("shipment.delete", id);
        return { data: undefined };
      },
      invalidatesTags: ["Shipments", "Audit"],
    }),

    // ------------------------------------------------------------------ //
    // Device mutations
    // ------------------------------------------------------------------ //
    registerDevice: build.mutation<
      Device,
      Omit<Device, "online"> & { ship?: string }
    >({
      queryFn: async (args) => {
        await delay();
        const { ship, ...rest } = args;
        const created: Device = { ...rest, online: true };
        db.devices.push(created);
        audit("device.register", created.id);
        if (ship) {
          const target = db.shipments.find((s) => s.id === ship);
          if (target && !target.dev) {
            target.dev = created.id;
            audit(`shipment.assign ${created.id}`, target.id);
          }
        }
        return { data: { ...created } };
      },
      invalidatesTags: ["Devices", "Shipments", "Audit"],
    }),
    updateDevice: build.mutation<
      Device,
      Pick<Device, "id"> & Partial<Omit<Device, "id">>
    >({
      queryFn: async (args) => {
        await delay();
        const found = db.devices.find((d) => d.id === args.id);
        if (!found) return { error: { status: 404, data: "Device not found" } };
        const { id: _id, ...patch } = args;
        Object.assign(found, patch);
        audit("device.update", found.id);
        return { data: { ...found } };
      },
      invalidatesTags: ["Devices", "Shipments", "Audit"],
    }),
    deleteDevice: build.mutation<void, string>({
      queryFn: async (id) => {
        await delay();
        const index = db.devices.findIndex((d) => d.id === id);
        if (index === -1)
          return { error: { status: 404, data: "Device not found" } };
        db.devices.splice(index, 1);
        const owner = db.shipments.find((s) => s.dev === id);
        if (owner) {
          owner.dev = null;
          audit("shipment.unassign", owner.id);
        }
        audit("device.delete", id);
        return { data: undefined };
      },
      invalidatesTags: ["Devices", "Shipments", "Audit"],
    }),

    // ------------------------------------------------------------------ //
    // Threshold mutations
    // ------------------------------------------------------------------ //
    updateThresholds: build.mutation<ThresholdSettings, ThresholdSettings>({
      query: ({ thresholds }) => ({
        url: "/thresholds/",
        method: "PATCH",
        body: {
          minimum_temperature: thresholds.min,
          maximum_temperature: thresholds.max,
          maximum_humidity: thresholds.rhMax,
          maximum_shock: thresholds.shockMax,
        },
      }),
      transformResponse: fromBackendThresholds,
      invalidatesTags: ["Thresholds"],
    }),
    /** Backend has no dedicated reset action; PATCHes back to the same
     * defaults ThresholdConfigView auto-creates a row with. */
    resetThresholds: build.mutation<ThresholdSettings, void>({
      query: () => ({
        url: "/thresholds/",
        method: "PATCH",
        body: {
          minimum_temperature: 2.0,
          maximum_temperature: 8.0,
          maximum_humidity: 70.0,
          maximum_shock: 2.0,
        },
      }),
      transformResponse: fromBackendThresholds,
      invalidatesTags: ["Thresholds"],
    }),

    // ------------------------------------------------------------------ //
    // Users / role mutations
    // ------------------------------------------------------------------ //
    changeRole: build.mutation<User, { username: string; role: Role }>({
      queryFn: async ({ username, role }) => {
        await delay();
        const found = db.users.find((u) => u.u === username);
        if (!found) return { error: { status: 404, data: "User not found" } };
        const from = found.role;
        found.role = role;
        audit(`user.role ${from} → ${role}`, found.u);
        return { data: { ...found } };
      },
      invalidatesTags: ["Users", "Audit"],
    }),

    // ------------------------------------------------------------------ //
    // Actuation mutations
    // ------------------------------------------------------------------ //
    setCoolingRelay: build.mutation<
      Shipment,
      { shipmentId: string; engaged: boolean }
    >({
      queryFn: async ({ shipmentId, engaged }) => {
        await delay();
        const found = db.shipments.find((s) => s.id === shipmentId);
        if (!found)
          return { error: { status: 404, data: "Shipment not found" } };
        found.relay = engaged;
        found.autoRelay = false;
        audit(
          `setCooling(${engaged ? "on" : "off"}) — manual`,
          found.dev ?? shipmentId,
        );
        return { data: { ...found, series: [...found.series] } };
      },
      invalidatesTags: ["Shipments", "Audit"],
    }),
    soundBuzzer: build.mutation<{ shipmentId: string }, { shipmentId: string }>(
      {
        queryFn: async ({ shipmentId }) => {
          await delay();
          const found = db.shipments.find((s) => s.id === shipmentId);
          if (!found)
            return { error: { status: 404, data: "Shipment not found" } };
          audit("soundBuzzer(10s)", found.dev ?? shipmentId);
          return { data: { shipmentId } };
        },
        invalidatesTags: ["Audit"],
      },
    ),
    acknowledgeBreach: build.mutation<Breach, { shipmentId: string }>({
      queryFn: async ({ shipmentId }) => {
        await delay();
        const found = db.breaches.find(
          (b) => b.ship === shipmentId && b.status === "ACTIVE",
        );
        if (!found) return { error: { status: 404, data: "No active breach" } };
        found.status = "ACKNOWLEDGED";
        audit("breach.acknowledge", found.ship);
        return { data: { ...found } };
      },
      invalidatesTags: ["Breaches", "Shipments", "Audit"],
    }),

    // ------------------------------------------------------------------ //
    // Export
    // ------------------------------------------------------------------ //
    exportBreachesCsv: build.mutation<CsvRow[], void>({
      queryFn: async () => {
        await delay();
        const rows: CsvRow[] = [
          ["time", "shipment", "rule", "detail", "outcome"],
          ...db.breaches.map((b) => [
            new Date(b.t * 1000).toISOString(),
            b.ship,
            b.rule,
            b.detail,
            b.outcome,
          ]),
        ];
        audit("breachlog.export", "CSV");
        return { data: rows };
      },
    }),
  }),
});

export const {
  useGetUsersQuery,
  useGetShipmentsQuery,
  useGetDevicesQuery,
  useGetBreachesQuery,
  useGetThresholdsQuery,
  useGetAuditLogQuery,
  useGetMeQuery,
  useLoginMutation,
  useExportBreachesCsvMutation,
  useCreateShipmentMutation,
  useUpdateShipmentMutation,
  useDeleteShipmentMutation,
  useRegisterDeviceMutation,
  useUpdateDeviceMutation,
  useDeleteDeviceMutation,
  useUpdateThresholdsMutation,
  useResetThresholdsMutation,
  useChangeRoleMutation,
  useSetCoolingRelayMutation,
  useSoundBuzzerMutation,
  useAcknowledgeBreachMutation,
} = coldlineApi;
