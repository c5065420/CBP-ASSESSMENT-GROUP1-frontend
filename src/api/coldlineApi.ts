import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { RootState } from "../app/store";
import type {
  ActuationCommand,
  AppUser,
  Breach,
  Role,
  SensorReading,
  ThresholdConfig,
} from "./types";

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
  tagTypes: ["Readings", "Breaches", "Commands", "Thresholds", "Users"],
  endpoints: (build) => ({
    // ------------------------------------------------------------------ //
    // Auth
    // ------------------------------------------------------------------ //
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
    register: build.mutation<
      { token: string; username: string; role: Role },
      {
        username: string;
        email: string;
        password: string;
        password_confirm: string;
      }
    >({
      query: (body) => ({
        url: "/auth/register/",
        method: "POST",
        body,
      }),
    }),
    requestPasswordReset: build.mutation<{ detail: string }, { email: string }>({
      query: (body) => ({
        url: "/auth/password-reset/",
        method: "POST",
        body,
      }),
    }),
    confirmPasswordReset: build.mutation<
      { detail: string },
      { uid: string; token: string; password: string; password_confirm: string }
    >({
      query: (body) => ({
        url: "/auth/password-reset/confirm/",
        method: "POST",
        body,
      }),
    }),

    // ------------------------------------------------------------------ //
    // Users — admin-only account directory and role management.
    // ------------------------------------------------------------------ //
    getUsers: build.query<AppUser[], void>({
      query: () => "/users/",
      providesTags: ["Users"],
    }),
    updateUserRole: build.mutation<AppUser, { id: number; role: Role }>({
      query: ({ id, role }) => ({
        url: `/users/${id}/role/`,
        method: "PATCH",
        body: { role },
      }),
      invalidatesTags: ["Users"],
    }),
    deleteUser: build.mutation<void, number>({
      query: (id) => ({
        url: `/users/${id}/`,
        method: "DELETE",
      }),
      invalidatesTags: ["Users"],
    }),

    // ------------------------------------------------------------------ //
    // Readings
    // ------------------------------------------------------------------ //
    getReadings: build.query<SensorReading[], void>({
      query: () => "/readings/",
      providesTags: ["Readings"],
    }),
    getReading: build.query<SensorReading, number>({
      query: (id) => `/readings/${id}/`,
      providesTags: (_result, _error, id) => [{ type: "Readings", id }],
    }),

    // ------------------------------------------------------------------ //
    // Thresholds
    // ------------------------------------------------------------------ //
    getThresholds: build.query<ThresholdConfig, void>({
      query: () => "/thresholds/",
      providesTags: ["Thresholds"],
    }),
    updateThresholds: build.mutation<
      ThresholdConfig,
      Partial<Omit<ThresholdConfig, "updated_at">>
    >({
      query: (patch) => ({
        url: "/thresholds/",
        method: "PATCH",
        body: patch,
      }),
      invalidatesTags: ["Thresholds"],
    }),

    // ------------------------------------------------------------------ //
    // Breaches
    // ------------------------------------------------------------------ //
    getBreaches: build.query<Breach[], void>({
      query: () => "/breaches/",
      providesTags: ["Breaches"],
    }),
    getBreach: build.query<Breach, number>({
      query: (id) => `/breaches/${id}/`,
      providesTags: (_result, _error, id) => [{ type: "Breaches", id }],
    }),
    acknowledgeBreach: build.mutation<Breach, number>({
      query: (id) => ({
        url: `/breaches/${id}/acknowledge/`,
        method: "POST",
      }),
      invalidatesTags: ["Breaches"],
    }),

    // ------------------------------------------------------------------ //
    // Commands — acknowledging a command is restricted to the simulator's
    // machine account (see coldchain_backend/permissions.py IsSimulator),
    // so this UI only ever reads command status, never writes it.
    // ------------------------------------------------------------------ //
    getCommands: build.query<ActuationCommand[], void>({
      query: () => "/commands/",
      providesTags: ["Commands"],
    }),
    getPendingCommands: build.query<ActuationCommand[], void>({
      query: () => "/commands/pending/",
      providesTags: ["Commands"],
    }),
  }),
});

export const {
  useLoginMutation,
  useRegisterMutation,
  useRequestPasswordResetMutation,
  useConfirmPasswordResetMutation,
  useGetUsersQuery,
  useUpdateUserRoleMutation,
  useDeleteUserMutation,
  useGetReadingsQuery,
  useGetReadingQuery,
  useGetThresholdsQuery,
  useUpdateThresholdsMutation,
  useGetBreachesQuery,
  useGetBreachQuery,
  useAcknowledgeBreachMutation,
  useGetCommandsQuery,
  useGetPendingCommandsQuery,
} = coldlineApi;
