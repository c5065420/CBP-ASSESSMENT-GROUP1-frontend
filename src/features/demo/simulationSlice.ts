import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "../../app/store";

/** Matching the HTML's default 6× speed (300ms). */
export const DEFAULT_TICK_MS = 300;

export interface SimulationState {
  running: boolean;
  tickMs: number;
  /** Sim clock in seconds from midnight (S.clock in the HTML). */
  clock: number;
  /** Shipment id currently under forced excursion, or null. */
  forcedShipmentId: string | null;
}

const initialState: SimulationState = {
  running: true,
  tickMs: DEFAULT_TICK_MS,
  clock: 8 * 3600,
  forcedShipmentId: null,
};

const simulationSlice = createSlice({
  name: "simulation",
  initialState,
  reducers: {
    toggleRunning(state) {
      state.running = !state.running;
    },
    setTickMs(state, action: PayloadAction<number>) {
      state.tickMs = action.payload;
    },
    advanceClock(state, action: PayloadAction<number>) {
      state.clock += action.payload;
    },
    setForced(state, action: PayloadAction<string | null>) {
      state.forcedShipmentId = action.payload;
    },
    /** Drop a forced reference if its shipment was deleted by a dialog. */
    clearForcedIfMissing(state, action: PayloadAction<string[]>) {
      const alive = action.payload;
      if (state.forcedShipmentId && !alive.includes(state.forcedShipmentId)) {
        state.forcedShipmentId = null;
      }
    },
  },
});

export const {
  toggleRunning,
  setTickMs,
  advanceClock,
  setForced,
  clearForcedIfMissing,
} = simulationSlice.actions;

export const selectSimulation = (state: RootState): SimulationState =>
  state.simulation;
export const selectSimClock = (state: RootState): number =>
  state.simulation.clock;

export default simulationSlice.reducer;
