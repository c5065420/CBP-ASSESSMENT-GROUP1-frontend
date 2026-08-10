import { configureStore } from "@reduxjs/toolkit";
import { coldlineApi } from "../api/coldlineApi";
import authReducer from "../features/auth/authSlice";
import simulationReducer from "../features/demo/simulationSlice";

export const store = configureStore({
  reducer: {
    [coldlineApi.reducerPath]: coldlineApi.reducer,
    auth: authReducer,
    simulation: simulationReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(coldlineApi.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
